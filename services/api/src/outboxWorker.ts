import { Queue, Worker, type Job } from 'bullmq';
import { Redis } from 'ioredis';
import type pg from 'pg';
import type { AppConfig } from './config.js';
import { withSystemTransaction } from './db.js';

const BACKOFF_SECONDS = [30, 120, 600]; // 30s, 2m, 10m exponential backoff -> DLQ
const QUEUE_NAME = 'proudlineage-outbox';

interface OutboxJobRow {
  id: string;
  vault_id: string | null;
  idempotency_key?: string;
  job_type: string;
  payload: Record<string, unknown>;
  attempts: number;
}

async function executeJob(pool: pg.Pool, config: AppConfig, job: OutboxJobRow): Promise<void> {
  if (job.job_type === 'VOICE_AI_EXTRACT') {
    const resp = await fetch(`${config.aiWorkerUrl}/v1/voice/extract`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-worker-secret': config.aiWorkerSharedSecret,
      },
      body: JSON.stringify(job.payload),
    });
    if (!resp.ok) {
      throw new Error(`AI worker returned ${resp.status}: ${await resp.text()}`);
    }
    const data = (await resp.json()) as {
      asr_provider: string;
      transcript_text: string;
      segments: unknown[];
      proposals: Array<{
        entity_type: string;
        field_name: string;
        proposed_value: unknown;
        transcript_span_start_ms: number;
        transcript_span_end_ms: number;
        transcript_verbatim: string;
        confidence_score: number;
      }>;
    };

    await withSystemTransaction(pool, async (client) => {
      const memoryId = String(job.payload.memoryId);
      // Lock the memory and never let a late-finishing AI job resurrect a
      // revoked recording or attach derived assertions to it.
      const memRes = await client.query<{ revoked_at: string | null; vault_id: string }>(
        `SELECT revoked_at, vault_id FROM voice_memories WHERE id = $1 FOR UPDATE`,
        [memoryId],
      );
      const mem = memRes.rows[0];
      if (!mem || mem.revoked_at) {
        await client.query(`UPDATE domain_outbox SET status = 'DONE', processed_at = NOW() WHERE id = $1`, [job.id]);
        return;
      }
      await client.query(
        `UPDATE voice_memories
         SET transcript_status = 'COMPLETED', asr_provider = $2, transcript_text = $3, transcript_segments = $4::jsonb
         WHERE id = $1 AND revoked_at IS NULL`,
        [memoryId, data.asr_provider, data.transcript_text, JSON.stringify(data.segments ?? [])],
      );
      for (const prop of data.proposals ?? []) {
        if (!prop.transcript_verbatim?.trim()) continue;
        await client.query(
          `INSERT INTO assertions (
             vault_id, entity_type, entity_id, field_name, proposed_value, status, source_type,
             voice_memory_id, transcript_span_start_ms, transcript_span_end_ms, transcript_verbatim, confidence_score
           )
           VALUES ($1, $2, $3, $4, $5::jsonb, 'PROPOSED', 'VOICE_AI', $6, $7, $8, $9, $10)`,
          [
            job.vault_id ?? mem.vault_id,
            prop.entity_type,
            String(job.payload.personId),
            prop.field_name,
            JSON.stringify(prop.proposed_value),
            memoryId,
            prop.transcript_span_start_ms,
            prop.transcript_span_end_ms,
            prop.transcript_verbatim,
            prop.confidence_score,
          ],
        );
      }
      await client.query(`UPDATE domain_outbox SET status = 'DONE', processed_at = NOW() WHERE id = $1`, [job.id]);
    });
  } else {
    await withSystemTransaction(pool, async (client) => {
      await client.query(`UPDATE domain_outbox SET status = 'DONE', processed_at = NOW() WHERE id = $1`, [job.id]);
    });
  }
}

export async function processNextOutboxBatch(pool: pg.Pool, config: AppConfig): Promise<number> {
  const jobs = await withSystemTransaction(pool, async (client) => {
    const res = await client.query<OutboxJobRow>(
      `UPDATE domain_outbox
       SET status = 'PROCESSING', attempts = attempts + 1
       WHERE id IN (
         SELECT id FROM domain_outbox
         WHERE status = 'PENDING' AND next_attempt_at <= NOW()
         ORDER BY created_at ASC
         LIMIT 5
         FOR UPDATE SKIP LOCKED
       )
       RETURNING id, vault_id, idempotency_key, job_type, payload, attempts`,
    );
    return res.rows;
  });

  for (const job of jobs) {
    try {
      await executeJob(pool, config, job);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await withSystemTransaction(pool, async (client) => {
        if (job.attempts >= BACKOFF_SECONDS.length) {
          await client.query(`UPDATE domain_outbox SET status = 'DLQ', last_error = $2 WHERE id = $1`, [job.id, msg]);
          if (job.job_type === 'VOICE_AI_EXTRACT' && job.payload.memoryId) {
            await client.query(`UPDATE voice_memories SET transcript_status = 'FAILED_DLQ' WHERE id = $1`, [
              String(job.payload.memoryId),
            ]);
          }
        } else {
          const delaySec = BACKOFF_SECONDS[job.attempts - 1] ?? 600;
          await client.query(
            `UPDATE domain_outbox
             SET status = 'PENDING', next_attempt_at = NOW() + ($2 || ' seconds')::interval, last_error = $3
             WHERE id = $1`,
            [job.id, String(delaySec), msg],
          );
        }
      });
    }
  }
  return jobs.length;
}

export interface OutboxRuntime {
  stop: () => Promise<void>;
}

/**
 * Starts dual-mode Outbox processing:
 * - When REDIS_URL is configured: dispatches transactional outbox events onto BullMQ over Redis
 *   with exponential backoff (30s, 2m, 10m) and DLQ persistence.
 * - Otherwise (lean Phase 1 Beta): polls PostgreSQL domain_outbox directly.
 */
export function startOutboxRuntime(pool: pg.Pool, config: AppConfig, redisClient?: Redis | null): OutboxRuntime {
  if (config.redisUrl && redisClient) {
    const queue = new Queue(QUEUE_NAME, {
      connection: redisClient,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 30_000 },
        removeOnComplete: 500,
        removeOnFail: false,
      },
    });

    const worker = new Worker(
      QUEUE_NAME,
      async (bullJob: Job<OutboxJobRow>) => {
        await executeJob(pool, config, bullJob.data);
      },
      { connection: redisClient.duplicate({ maxRetriesPerRequest: null }) },
    );

    worker.on('failed', async (bullJob, err) => {
      if (!bullJob) return;
      const isFinal = bullJob.attemptsMade >= 3;
      await withSystemTransaction(pool, async (client) => {
        await client.query(`UPDATE domain_outbox SET status = $2, last_error = $3 WHERE id = $1`, [
          bullJob.data.id,
          isFinal ? 'DLQ' : 'PENDING',
          err.message,
        ]);
        if (isFinal && bullJob.data.job_type === 'VOICE_AI_EXTRACT' && bullJob.data.payload.memoryId) {
          await client.query(`UPDATE voice_memories SET transcript_status = 'FAILED_DLQ' WHERE id = $1`, [
            String(bullJob.data.payload.memoryId),
          ]);
        }
      }).catch(() => {});
    });

    const dispatcher = setInterval(async () => {
      try {
        const claimed = await withSystemTransaction(pool, async (client) => {
          const res = await client.query<OutboxJobRow>(
            `UPDATE domain_outbox
             SET status = 'PROCESSING'
             WHERE id IN (
               SELECT id FROM domain_outbox
               WHERE status = 'PENDING' AND next_attempt_at <= NOW()
               ORDER BY created_at ASC
               LIMIT 10
               FOR UPDATE SKIP LOCKED
             )
             RETURNING id, vault_id, idempotency_key, job_type, payload, attempts`,
          );
          return res.rows;
        });

        for (const row of claimed) {
          await queue.add(row.job_type, row, { jobId: row.idempotency_key ?? row.id });
        }
      } catch (err) {
        console.error(JSON.stringify({ level: 'error', msg: 'bullmq_dispatch_error', error: String(err) }));
      }
    }, 3000);

    return {
      stop: async () => {
        clearInterval(dispatcher);
        await worker.close();
        await queue.close();
      },
    };
  }

  const poller = setInterval(() => {
    processNextOutboxBatch(pool, config).catch((err) => {
      console.error(JSON.stringify({ level: 'error', msg: 'outbox_poll_error', error: String(err) }));
    });
  }, 5000);

  return {
    stop: async () => {
      clearInterval(poller);
    },
  };
}

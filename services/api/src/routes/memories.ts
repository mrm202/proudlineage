import crypto from 'node:crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';
import type pg from 'pg';
import { z } from 'zod';
import { VoiceMemoryPresignRequestSchema } from '@proudlineage/contracts';
import type { AppConfig } from '../config.js';
import { withSystemTransaction, withVaultTransaction } from '../db.js';
import { requireAuth, requireVaultRole, requireWritableVault } from '../middleware.js';
import { recordComplianceAuditLog } from '../security.js';

const CreateEventSchema = z.object({
  person_id: z.string().uuid(),
  event_type: z.enum(['BIRTH', 'MARRIAGE', 'MIGRATION', 'GRADUATION', 'MEMORIAL', 'CUSTOM']),
  title: z.string().min(2).max(200),
  description: z.string().max(2000).optional(),
  event_date: z.string().nullable().optional(),
  date_qualifier: z.enum(['EXACT', 'ABT', 'BEF', 'AFT', 'BET']).default('EXACT'),
  date_phrase: z.string().nullable().optional(),
  location: z.string().max(200).optional(),
  privacy_class: z.enum(['PUBLIC_DECEASED', 'FAMILY_LIVING', 'BRANCH_ONLY', 'ONLY_ME']).default('FAMILY_LIVING'),
});

function buildR2Client(config: AppConfig): S3Client {
  if (!config.r2Endpoint || !config.r2AccessKeyId || !config.r2SecretAccessKey) {
    throw new Error('Cloudflare R2 credentials (R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) are required.');
  }
  return new S3Client({
    region: 'auto',
    endpoint: config.r2Endpoint,
    credentials: {
      accessKeyId: config.r2AccessKeyId,
      secretAccessKey: config.r2SecretAccessKey,
    },
  });
}

export function registerMemoryAndTimelineRoutes(app: FastifyInstance, pool: pg.Pool, config: AppConfig) {
  const auth = requireAuth(config);

  app.get(
    '/v1/vaults/:vaultId/timeline',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      const { personId } = request.query as { personId?: string };

      return withVaultTransaction(pool, ctx, async (client) => {
        const eventsRes = await client.query(
          `SELECT le.*, pn.full_name AS person_name
           FROM life_events le
           LEFT JOIN person_names pn ON pn.person_id = le.person_id AND pn.is_primary = TRUE
           WHERE ($1::uuid IS NULL OR le.person_id = $1::uuid)
           ORDER BY le.event_date DESC NULLS LAST, le.created_at DESC
           LIMIT 200`,
          [personId ?? null],
        );

        const memoriesRes = await client.query(
          `SELECT vm.id, vm.person_id, vm.r2_object_key, vm.codec, vm.duration_ms, vm.size_bytes,
                  vm.prompt_text, vm.cloud_ai_opt_in, vm.asr_provider, vm.transcript_status,
                  vm.transcript_text, vm.transcript_segments, vm.privacy_class, vm.created_at,
                  pn.full_name AS person_name
           FROM voice_memories vm
           LEFT JOIN person_names pn ON pn.person_id = vm.person_id AND pn.is_primary = TRUE
           WHERE ($1::uuid IS NULL OR vm.person_id = $1::uuid)
           ORDER BY vm.created_at DESC
           LIMIT 100`,
          [personId ?? null],
        );

        // "On This Decade" resurfacing (events 10, 20, 30, 40, 50 years ago)
        const currentYear = new Date().getUTCFullYear();
        const onThisDecade = eventsRes.rows.filter((ev) => {
          if (!ev.event_date) return false;
          const yr = Number(String(ev.event_date).slice(0, 4));
          const diff = currentYear - yr;
          return diff >= 10 && diff % 10 === 0;
        });

        // Upcoming birthdays in next 45 days
        const birthdaysRes = await client.query(
          `SELECT p.id, pn.full_name, p.birth_date::text
           FROM persons p
           LEFT JOIN person_names pn ON pn.person_id = p.id AND pn.is_primary = TRUE
           WHERE p.birth_date IS NOT NULL AND p.tombstoned_at IS NULL AND p.merged_into_person_id IS NULL`,
        );

        return {
          events: eventsRes.rows,
          voiceMemories: memoriesRes.rows,
          onThisDecade,
          reminders: birthdaysRes.rows.slice(0, 12),
        };
      });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/events',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = CreateEventSchema.parse(request.body);

      const ev = await withVaultTransaction(pool, ctx, async (client) => {
        const personCheck = await client.query(
          `SELECT 1 FROM persons WHERE id = $1 AND vault_id = $2`,
          [body.person_id, ctx.vaultId],
        );
        if (personCheck.rowCount === 0) return null;

        const aRes = await client.query<{ id: string }>(
          `INSERT INTO assertions (vault_id, entity_type, entity_id, field_name, proposed_value, status, source_type, created_by)
           VALUES ($1, 'LIFE_EVENT', $2, $3, $4::jsonb, 'ACCEPTED', 'MANUAL', $5)
           RETURNING id`,
          [ctx.vaultId, body.person_id, body.event_type, JSON.stringify(body), ctx.userId],
        );

        const ins = await client.query(
          `INSERT INTO life_events (
             vault_id, person_id, event_type, title, description, event_date,
             date_qualifier, date_phrase, location, privacy_class, source_assertion_id, created_by
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           RETURNING *`,
          [
            ctx.vaultId,
            body.person_id,
            body.event_type,
            body.title,
            body.description ?? null,
            body.event_date ?? null,
            body.date_qualifier,
            body.date_phrase ?? null,
            body.location ?? null,
            body.privacy_class,
            aRes.rows[0].id,
            ctx.userId,
          ],
        );
        return ins.rows[0];
      });

      if (!ev) return reply.code(404).send({ error: 'PERSON_NOT_FOUND' });
      return reply.code(201).send({ event: ev });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/memories/presign',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = VoiceMemoryPresignRequestSchema.parse(request.body);

      const personExists = await withVaultTransaction(pool, ctx, async (client) => {
        const r = await client.query(`SELECT 1 FROM persons WHERE id = $1 AND vault_id = $2`, [
          body.person_id,
          ctx.vaultId,
        ]);
        return (r.rowCount ?? 0) > 0;
      });
      if (!personExists) return reply.code(404).send({ error: 'PERSON_NOT_FOUND' });

      if (body.cloud_ai_opt_in) {
        const quota = await withVaultTransaction(pool, ctx, async (client) => {
          const r = await client.query<{ subscription_tier: string; ai_minutes_quota: number; ai_minutes_used: number }>(
            `SELECT subscription_tier, ai_minutes_quota, ai_minutes_used FROM vaults WHERE id = $1`,
            [ctx.vaultId],
          );
          return r.rows[0];
        });
        const effectiveQuota = quota
          ? Math.max(quota.ai_minutes_quota, quota.subscription_tier === 'FREE' ? 5 : 0)
          : 5;
        if (quota && quota.ai_minutes_used >= effectiveQuota) {
          return reply.code(402).send({
            error: 'AI_QUOTA_EXCEEDED',
            quota_type: 'VOICE_AI_MINUTES',
            limit: effectiveQuota,
            used: quota.ai_minutes_used,
            upgrade_tier: 'ADDON_VOICE_120',
            message: 'Voice AI minutes exhausted. Purchase a 120-min Voice Pack (₹299 / $9.99) or Household Vault.',
          });
        }
      }

      const memoryId = crypto.randomUUID();
      const ext = body.codec === 'opus_24kbps_m4a' ? 'm4a' : 'webm';
      const r2Key = `vaults/${ctx.vaultId}/memories/${memoryId}.${ext}`;

      const r2 = buildR2Client(config);
      const uploadUrl = await getSignedUrl(
        r2,
        new PutObjectCommand({
          Bucket: config.r2BucketName,
          Key: r2Key,
          ContentType: body.codec === 'opus_24kbps_m4a' ? 'audio/mp4' : 'audio/webm;codecs=opus',
        }),
        { expiresIn: 900 },
      );

      const memory = await withVaultTransaction(pool, ctx, async (client) => {
        const res = await client.query(
          `INSERT INTO voice_memories (
             id, vault_id, person_id, recorded_by_user_id, r2_object_key, codec,
             duration_ms, size_bytes, prompt_id, prompt_text, all_party_consent_attested,
             consent_participants, cloud_ai_opt_in, privacy_class
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, $11::jsonb, $12, $13)
           RETURNING *`,
          [
            memoryId,
            ctx.vaultId,
            body.person_id,
            ctx.userId,
            r2Key,
            body.codec,
            body.duration_ms,
            body.size_bytes,
            body.prompt_id ?? null,
            body.prompt_text ?? null,
            JSON.stringify(body.consent_participants),
            body.cloud_ai_opt_in,
            body.privacy_class,
          ],
        );

        await client.query(
          `INSERT INTO consents (user_id, vault_id, purpose, granted, policy_version, metadata)
           VALUES ($1, $2, 'ALL_PARTY_RECORDING', TRUE, '2026.12.v3', $3::jsonb),
                  ($1, $2, 'CLOUD_AI_ASR_LLM', $4, '2026.12.v3', $3::jsonb)`,
          [ctx.userId, ctx.vaultId, JSON.stringify({ memoryId }), body.cloud_ai_opt_in],
        );

        return res.rows[0];
      });

      return reply.code(201).send({ memory, upload_url: uploadUrl, r2_object_key: r2Key });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/memories/:memoryId/complete',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { memoryId } = request.params as { memoryId: string };

      const result = await withVaultTransaction(pool, ctx, async (client) => {
        const memRes = await client.query(
          `SELECT * FROM voice_memories WHERE id = $1 AND vault_id = $2 FOR UPDATE`,
          [memoryId, ctx.vaultId],
        );
        if (memRes.rowCount === 0) return null;
        const mem = memRes.rows[0];

        if (mem.revoked_at) {
          return { memory: mem, queued: false, message: 'Recording was revoked; processing skipped.' };
        }
        // Complete is idempotent: never re-charge AI minutes or re-queue an
        // already submitted / processed recording.
        if (mem.transcript_status !== 'UPLOADED') {
          return {
            memory: mem,
            queued: mem.transcript_status === 'QUEUED' || mem.transcript_status === 'COMPLETED',
            message: 'Recording was already submitted for processing.',
          };
        }
        if (!mem.cloud_ai_opt_in || !config.aiWorkerUrl) {
          return {
            memory: mem,
            queued: false,
            message: mem.cloud_ai_opt_in
              ? 'Audio saved safely (AI transcription service is not enabled).'
              : 'Audio saved safely (Cloud AI opt-in is disabled).',
          };
        }

        // Collect up to 50 vault-specific relative names & hometowns for Sarvam saaras:v4 Keyterm Prompting
        const keytermsRes = await client.query<{ term: string }>(
          `SELECT DISTINCT full_name AS term FROM person_names WHERE vault_id = $1
           UNION
           SELECT DISTINCT hometown AS term FROM persons WHERE vault_id = $1 AND hometown IS NOT NULL
           LIMIT 50`,
          [ctx.vaultId],
        );
        const keyterms = keytermsRes.rows.map((r) => r.term);

        await client.query(`UPDATE voice_memories SET transcript_status = 'QUEUED' WHERE id = $1`, [memoryId]);
        await client.query(
          `UPDATE vaults SET ai_minutes_used = ai_minutes_used + GREATEST(1, CEIL($2::numeric / 60000.0))::int WHERE id = $1`,
          [ctx.vaultId, mem.duration_ms ?? 60000],
        );
        await client.query(
          `INSERT INTO domain_outbox (vault_id, idempotency_key, job_type, payload)
           VALUES ($1, $2, 'VOICE_AI_EXTRACT', $3::jsonb)
           ON CONFLICT (idempotency_key) DO NOTHING`,
          [
            ctx.vaultId,
            `VOICE_AI_EXTRACT:${memoryId}:${mem.r2_object_key}`,
            JSON.stringify({
              vaultId: ctx.vaultId,
              memoryId,
              personId: mem.person_id,
              r2ObjectKey: mem.r2_object_key,
              keyterms,
            }),
          ],
        );

        return {
          memory: { ...mem, transcript_status: 'QUEUED' },
          queued: true,
          message: 'Audio saved safely; AI transcription queued with vault keyterms.',
        };
      });

      if (!result) return reply.code(404).send({ error: 'NOT_FOUND' });
      return reply.send(result);
    },
  );

  // One-tap audio, transcript, and derived-assertion revocation (Compliance Domain #4)
  app.post(
    '/v1/vaults/:vaultId/memories/:memoryId/revoke',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { memoryId } = request.params as { memoryId: string };

      const revoked = await withVaultTransaction(pool, ctx, async (client) => {
        const res = await client.query(
          `UPDATE voice_memories
           SET revoked_at = NOW(), transcript_status = 'REVOKED', transcript_text = NULL, transcript_segments = '[]'::jsonb
           WHERE id = $1 AND vault_id = $2
           RETURNING id`,
          [memoryId, ctx.vaultId],
        );
        if (res.rowCount === 0) return false;

        await client.query(
          `UPDATE assertions SET status = 'REVOKED' WHERE vault_id = $1 AND voice_memory_id = $2`,
          [ctx.vaultId, memoryId],
        );
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'VOICE_MEMORY_REVOKED',
          resourceType: 'VOICE_MEMORY',
          resourceId: memoryId,
          ipAddress: request.ip,
        });
        return true;
      });

      if (!revoked) return reply.code(404).send({ error: 'NOT_FOUND' });
      return reply.send({ revoked: true, memory_id: memoryId });
    },
  );

  // Zero-Login Weekly Elder Story Prompts (Remento / StoryWorth flow)
  app.post(
    '/v1/vaults/:vaultId/story-prompts',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = z
        .object({
          person_id: z.string().uuid(),
          prompt_text: z.string().min(6).max(400),
          cadence: z.enum(['ONCE', 'WEEKLY_SUNDAY']).default('WEEKLY_SUNDAY'),
        })
        .parse(request.body);

      const personExists = await withVaultTransaction(pool, ctx, async (client) => {
        const r = await client.query(`SELECT 1 FROM persons WHERE id = $1 AND vault_id = $2`, [
          body.person_id,
          ctx.vaultId,
        ]);
        return (r.rowCount ?? 0) > 0;
      });
      if (!personExists) return reply.code(404).send({ error: 'PERSON_NOT_FOUND' });

      const token = jwt.sign(
        {
          kind: 'STORY_PROMPT',
          vaultId: ctx.vaultId,
          personId: body.person_id,
          promptText: body.prompt_text,
          cadence: body.cadence,
          createdBy: ctx.userId,
        },
        config.jwtAccessSecret,
        { expiresIn: '30d' },
      );

      await withVaultTransaction(pool, ctx, async (client) => {
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'STORY_PROMPT_LINK_CREATED',
          resourceType: 'STORY_PROMPT',
          resourceId: body.person_id,
          ipAddress: request.ip,
          metadata: { cadence: body.cadence },
        });
      });

      const shareUrl = `${config.appBaseUrl}/story/${token}`;
      return reply.code(201).send({
        token,
        share_url: shareUrl,
        prompt_text: body.prompt_text,
        whatsapp_message: `Namaste! Please tap this link (no login needed) to record a 1-minute family story for our Family Chronicle: "${body.prompt_text}" -> ${shareUrl}`,
      });
    },
  );

  app.get('/v1/story-prompts/:token', async (request, reply) => {
    const { token } = request.params as { token: string };
    let claims: { kind?: string; vaultId: string; personId: string; promptText: string; cadence?: string };
    try {
      claims = jwt.verify(token, config.jwtAccessSecret) as typeof claims;
    } catch {
      return reply.code(401).send({ error: 'PROMPT_LINK_INVALID' });
    }
    if (claims.kind !== 'STORY_PROMPT') return reply.code(400).send({ error: 'INVALID_PROMPT_TOKEN' });

    const info = await withSystemTransaction(pool, async (client) => {
      const res = await client.query<{ vault_name: string; person_name: string | null }>(
        `SELECT v.name AS vault_name,
                (SELECT pn.full_name FROM person_names pn WHERE pn.person_id = p.id ORDER BY pn.is_primary DESC LIMIT 1) AS person_name
         FROM vaults v
         JOIN persons p ON p.vault_id = v.id AND p.id = $2
         WHERE v.id = $1`,
        [claims.vaultId, claims.personId],
      );
      return res.rows[0] ?? null;
    });
    if (!info) return reply.code(404).send({ error: 'PROMPT_TARGET_NOT_FOUND' });
    return reply.send({
      vault_name: info.vault_name,
      person_name: info.person_name ?? 'Family Elder',
      prompt_text: claims.promptText,
      cadence: claims.cadence ?? 'WEEKLY_SUNDAY',
    });
  });

  app.post('/v1/story-prompts/:token/submit', async (request, reply) => {
    const { token } = request.params as { token: string };
    let claims: { kind?: string; vaultId: string; personId: string; promptText: string; createdBy: string };
    try {
      claims = jwt.verify(token, config.jwtAccessSecret) as typeof claims;
    } catch {
      return reply.code(401).send({ error: 'PROMPT_LINK_INVALID' });
    }
    if (claims.kind !== 'STORY_PROMPT') return reply.code(400).send({ error: 'INVALID_PROMPT_TOKEN' });

    const body = z
      .object({
        speaker_name: z.string().min(1).max(120),
        story_text: z.string().min(4).max(4000).optional(),
        include_audio: z.boolean().default(false),
        duration_ms: z.number().int().min(1000).max(900_000).optional(),
        size_bytes: z.number().int().min(1).max(25_000_000).optional(),
        all_party_consent_attested: z.literal(true),
      })
      .parse(request.body);

    const saved = await withSystemTransaction(pool, async (client) => {
      const target = await client.query<{ subscription_status: string }>(
        `SELECT v.subscription_status
         FROM persons p
         JOIN vaults v ON v.id = p.vault_id
         WHERE p.id = $1 AND p.vault_id = $2 AND p.tombstoned_at IS NULL`,
        [claims.personId, claims.vaultId],
      );
      if (target.rowCount === 0) return { invalidTarget: true as const };
      if (target.rows[0].subscription_status === 'CANCELLED_READ_ONLY') return { readOnly: true as const };

      let uploadUrl: string | null = null;
      let memoryId: string | null = null;

      if (body.include_audio) {
        memoryId = crypto.randomUUID();
        const r2Key = `vaults/${claims.vaultId}/memories/${memoryId}.webm`;
        const r2 = buildR2Client(config);
        uploadUrl = await getSignedUrl(
          r2,
          new PutObjectCommand({ Bucket: config.r2BucketName, Key: r2Key, ContentType: 'audio/webm;codecs=opus' }),
          { expiresIn: 900 },
        );
        await client.query(
          `INSERT INTO voice_memories (
             id, vault_id, person_id, recorded_by_user_id, r2_object_key, codec,
             duration_ms, size_bytes, prompt_text, all_party_consent_attested,
             consent_participants, cloud_ai_opt_in, privacy_class
           )
           VALUES ($1, $2, $3, $4, $5, 'opus_24kbps_webm', $6, $7, $8, TRUE, $9::jsonb, TRUE, 'FAMILY_LIVING')`,
          [
            memoryId,
            claims.vaultId,
            claims.personId,
            claims.createdBy,
            r2Key,
            body.duration_ms ?? 30_000,
            body.size_bytes ?? 64_000,
            claims.promptText,
            JSON.stringify([body.speaker_name]),
          ],
        );
      }

      if (body.story_text) {
        const aRes = await client.query<{ id: string }>(
          `INSERT INTO assertions (vault_id, entity_type, entity_id, field_name, proposed_value, status, source_type, created_by)
           VALUES ($1, 'LIFE_EVENT', $2, 'story_prompt_reply', $3::jsonb, 'PROPOSED', 'MANUAL', $4) RETURNING id`,
          [
            claims.vaultId,
            claims.personId,
            JSON.stringify({ prompt: claims.promptText, speaker: body.speaker_name, text: body.story_text }),
            claims.createdBy,
          ],
        );
        await client.query(
          `INSERT INTO life_events (vault_id, person_id, event_type, title, description, event_date, source_assertion_id, created_by)
           VALUES ($1, $2, 'CUSTOM', $3, $4, CURRENT_DATE, $5, $6)`,
          [claims.vaultId, claims.personId, claims.promptText.slice(0, 120), body.story_text, aRes.rows[0].id, claims.createdBy],
        );
      }

      await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [claims.vaultId]);
      return { memory_id: memoryId, upload_url: uploadUrl };
    });

    if ('invalidTarget' in saved) return reply.code(404).send({ error: 'PROMPT_TARGET_NOT_FOUND' });
    if ('readOnly' in saved) return reply.code(403).send({ error: 'VAULT_READ_ONLY' });
    return reply.code(201).send({ submitted: true, ...saved });
  });
}

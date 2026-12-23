import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Redis } from 'ioredis';
import type pg from 'pg';
import { ZodError, z } from 'zod';
import { buildOpenApiSpec, TerminologyPackIdSchema } from '@proudlineage/contracts';
import {
  calculatePublicLineageChain,
  resolveAllFromAnchor,
  TERMINOLOGY_PACKS,
  type PublicCalculatorStep,
} from '@proudlineage/kinship-engine';
import type { DisplayQualifierMode, TerminologyPackId } from '@proudlineage/contracts';
import type { AppConfig } from './config.js';
import { withSystemTransaction } from './db.js';
import { verifyAccessToken } from './security.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerGovernanceRoutes } from './routes/governance.js';
import { registerIndiaHeritageRoutes } from './routes/india.js';
import { registerMemoryAndTimelineRoutes } from './routes/memories.js';
import { registerVaultRoutes } from './routes/vaults.js';

const PublicCalcSchema = z.object({
  steps: z
    .array(
      z.enum([
        'FATHER',
        'MOTHER',
        'ELDER_BROTHER',
        'YOUNGER_BROTHER',
        'SISTER',
        'SON',
        'DAUGHTER',
        'WIFE',
        'HUSBAND',
      ]),
    )
    .min(1)
    .max(6),
  terminology_pack: TerminologyPackIdSchema.default('hi-IN-north'),
  dialect_overrides: z.record(z.string()).optional(),
});

export function buildServer(pool: pg.Pool, config: AppConfig, redisClient?: Redis | null): FastifyInstance {
  const app = Fastify({
    logger: {
      level: config.nodeEnv === 'production' ? 'info' : 'debug',
      formatters: {
        level(label) {
          return { level: label };
        },
      },
    },
    trustProxy: true,
    bodyLimit: 25 * 1024 * 1024,
  });

  // Preserve exact UTF-8 raw body bytes for Stripe / Razorpay HMAC webhook verification
  app.addContentTypeParser('application/json', { parseAs: 'buffer' }, (req, body, done) => {
    const raw = body.toString('utf8');
    (req as unknown as { rawBody?: string }).rawBody = raw;
    if (!raw.trim()) {
      done(null, {});
      return;
    }
    try {
      done(null, JSON.parse(raw));
    } catch (err) {
      done(err as Error, undefined);
    }
  });

  // Security headers (HSTS, X-Frame-Options: DENY, nosniff, etc.)
  app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

  app.register(cors, {
    origin: config.nodeEnv === 'production' ? [config.appBaseUrl] : true,
    credentials: true,
  });

  // Strict per-IP / per-vault rate limiting (anti-scraping per Privacy Matrix #7)
  app.register(rateLimit, {
    max: 180,
    timeWindow: '1 minute',
    redis: redisClient ?? undefined,
    keyGenerator: (req) => {
      const vaultMatch = /\/v1\/vaults\/([0-9a-f-]{36})/i.exec(req.url);
      return vaultMatch ? `${req.ip}:${vaultMatch[1]}` : req.ip;
    },
  });

  // Structured production error handler (never leaks raw stack traces in prod)
  app.setErrorHandler((err, request, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({
        error: 'VALIDATION_ERROR',
        issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    const status = (err as { statusCode?: number })?.statusCode ?? 500;
    const message = err instanceof Error ? err.message : String(err);
    request.log.error({ err, url: request.url }, 'request_failed');
    return reply.code(status).send({
      error: status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR',
      message: config.nodeEnv === 'production' && status >= 500 ? 'An internal error occurred.' : message,
    });
  });

  // Strict performance & SLA observability hook (p95 API < 300ms, kinship < 100ms)
  app.addHook('onResponse', async (request, reply) => {
    const elapsedMs = Math.round(reply.elapsedTime);
    const isKinship = request.url.includes('/kinship/');
    if ((isKinship && elapsedMs > 100) || elapsedMs > 300) {
      request.log.warn(
        { url: request.url, method: request.method, statusCode: reply.statusCode, elapsedMs },
        'sla_latency_threshold_exceeded',
      );
    }
  });

  app.get('/v1/health', async (_request, reply) => {
    const dbOk = await pool
      .query('SELECT NOW() AS db_time')
      .then((r) => ({ ok: true, db_time: r.rows[0].db_time }))
      .catch((e) => ({ ok: false, error: String(e) }));

    const redisOk = redisClient
      ? await redisClient
          .ping()
          .then((pong) => ({ ok: pong === 'PONG' }))
          .catch((e) => ({ ok: false, error: String(e) }))
      : { ok: true, mode: 'pg-outbox-fallback' };

    let aiWorkerOk: { ok: boolean; status?: string; error?: string } = { ok: false, error: 'not_probed' };
    try {
      const resp = await fetch(`${config.aiWorkerUrl}/health`, { signal: AbortSignal.timeout(1500) });
      aiWorkerOk = resp.ok ? { ok: true, status: 'healthy' } : { ok: false, error: `http_${resp.status}` };
    } catch (e) {
      aiWorkerOk = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }

    const healthy = dbOk.ok && redisOk.ok;
    return reply.code(healthy ? 200 : 503).send({
      service: 'proudlineage-api',
      version: '3.0.0',
      ntp_server: config.certInNtpServer,
      database: dbOk,
      redis: redisOk,
      ai_worker: aiWorkerOk,
    });
  });

  app.get('/v1/ready', async (_request, reply) => {
    try {
      await pool.query('SELECT 1');
      return reply.send({ ready: true });
    } catch {
      return reply.code(503).send({ ready: false });
    }
  });

  app.get('/v1/openapi.json', async () => buildOpenApiSpec(`http://localhost:${config.port}`));
  app.get('/v1/kinship/packs', async () => ({ packs: Object.values(TERMINOLOGY_PACKS) }));

  // Public 60-Second Web Wedge SEO Kinship Calculator
  app.post('/v1/kinship/calculate', async (request) => {
    const body = PublicCalcSchema.parse(request.body);
    return calculatePublicLineageChain(
      body.steps as PublicCalculatorStep[],
      body.terminology_pack,
      body.dialect_overrides ?? {},
    );
  });

  // Public + Authenticated Transliteration-Aware Search across user vaults & public records
  app.get('/v1/search', async (request) => {
    const { q, scope } = request.query as { q?: string; scope?: 'all' | 'private' | 'public' };
    const query = (q ?? '').trim();
    if (!query) return { results: [], variants: [], scope: scope ?? 'all' };

    let authUserId: string | null = null;
    const authHeader = request.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        authUserId = verifyAccessToken(authHeader.slice(7).trim(), config).sub;
      } catch {
        authUserId = null;
      }
    }

    let variants: string[] = [query];
    try {
      const resp = await fetch(`${config.aiWorkerUrl}/v1/transliterate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query }),
        signal: AbortSignal.timeout(1500),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { variants?: string[] };
        if (Array.isArray(data.variants) && data.variants.length > 0) {
          variants = Array.from(new Set([query, ...data.variants.map((v) => v.trim()).filter(Boolean)]));
        }
      }
    } catch {
      // Fallback cleanly to SQL pattern search if AI worker is offline
    }

    const patterns = variants.slice(0, 8).map((v) => `%${v}%`);
    const rows = await withSystemTransaction(pool, async (client) => {
      const results: Array<Record<string, unknown>> = [];

      if (authUserId && scope !== 'public') {
        const priv = await client.query(
          `SELECT DISTINCT p.id AS person_id, p.vault_id, v.name AS vault_name,
                  v.terminology_pack, p.gender, p.living_status, p.hometown,
                  COALESCE(
                    (SELECT pn2.full_name FROM person_names pn2
                     WHERE pn2.person_id = p.id AND pn2.vault_id = p.vault_id
                     ORDER BY pn2.is_primary DESC, pn2.created_at ASC LIMIT 1),
                    pn.full_name
                  ) AS display_name,
                  pn.full_name AS matched_name,
                  pn.lang_script,
                  'PRIVATE_VAULT' AS source_scope
           FROM persons p
           JOIN vaults v ON v.id = p.vault_id
           JOIN vault_members vm ON vm.vault_id = v.id AND vm.user_id = $1
           LEFT JOIN person_names pn ON pn.person_id = p.id AND pn.vault_id = p.vault_id
           WHERE p.merged_into_person_id IS NULL
             AND p.tombstoned_at IS NULL
             AND (
               pn.full_name ILIKE ANY($2::text[])
               OR COALESCE(p.hometown, '') ILIKE ANY($2::text[])
               OR v.name ILIKE ANY($2::text[])
             )
           ORDER BY display_name ASC
           LIMIT 25`,
          [authUserId, patterns],
        );
        results.push(...priv.rows);
      }

      if (scope !== 'private') {
        const pub = await client.query(
          `SELECT DISTINCT p.id AS person_id, p.vault_id, v.name AS vault_name,
                  v.terminology_pack, p.gender, p.living_status, p.hometown,
                  COALESCE(
                    (SELECT pn2.full_name FROM person_names pn2
                     WHERE pn2.person_id = p.id AND pn2.vault_id = p.vault_id
                     ORDER BY pn2.is_primary DESC, pn2.created_at ASC LIMIT 1),
                    pn.full_name
                  ) AS display_name,
                  pn.full_name AS matched_name,
                  pn.lang_script,
                  'PUBLIC_ARCHIVE' AS source_scope
           FROM persons p
           JOIN vaults v ON v.id = p.vault_id
           LEFT JOIN person_names pn ON pn.person_id = p.id AND pn.vault_id = p.vault_id
           WHERE p.living_status = 'DECEASED'
             AND p.privacy_class = 'PUBLIC_DECEASED'
             AND p.merged_into_person_id IS NULL
             AND (
               pn.full_name ILIKE ANY($1::text[])
               OR COALESCE(p.hometown, '') ILIKE ANY($1::text[])
               OR v.name ILIKE ANY($1::text[])
             )
           ORDER BY display_name ASC
           LIMIT 25`,
          [patterns],
        );
        const seen = new Set(results.map((r) => `${r.vault_id}:${r.person_id}`));
        for (const r of pub.rows) {
          if (!seen.has(`${r.vault_id}:${r.person_id}`)) results.push(r);
        }
      }

      return results;
    });

    return { query, variants, authenticated: Boolean(authUserId), results: rows };
  });

  // Public Read-Only Historical Vaults (strictly PUBLIC_DECEASED records only)
  app.get('/v1/public/vaults', async () => {
    return withSystemTransaction(pool, async (client) => {
      const res = await client.query(
        `SELECT v.id, v.name, v.terminology_pack, COUNT(p.id)::int AS person_count
         FROM vaults v
         JOIN persons p ON p.vault_id = v.id
         GROUP BY v.id
         HAVING BOOL_AND(p.living_status = 'DECEASED' AND p.privacy_class = 'PUBLIC_DECEASED')
         ORDER BY v.id`,
      );
      return { vaults: res.rows };
    });
  });

  app.get('/v1/public/vaults/:vaultId/graph', async (request, reply) => {
    const { vaultId } = request.params as { vaultId: string };
    const { anchorPersonId } = request.query as { anchorPersonId?: string };

    const data = await withSystemTransaction(pool, async (client) => {
      const vRes = await client.query(
        `SELECT id, name, graph_version, terminology_pack, dialect_overrides, display_qualifier_mode,
                subscription_tier, subscription_status
         FROM vaults WHERE id = $1`,
        [vaultId],
      );
      if (vRes.rowCount === 0) return null;
      const vault = vRes.rows[0];

      const personsRes = await client.query(
        `SELECT id, vault_id, version_id, gender, living_status, privacy_class,
                birth_date::text, birth_date_qualifier, birth_date_phrase,
                death_date::text, birth_order_ordinal, hometown, is_minor, tombstoned_at
         FROM persons
         WHERE vault_id = $1 AND living_status = 'DECEASED' AND privacy_class = 'PUBLIC_DECEASED' AND merged_into_person_id IS NULL
         ORDER BY created_at ASC`,
        [vaultId],
      );
      if (personsRes.rowCount === 0) return 'PRIVATE_ONLY' as const;

      const personIds = personsRes.rows.map((p) => p.id);
      const namesRes = await client.query(
        `SELECT id, person_id, name_type, lang_script, full_name, given_name, surname, is_primary
         FROM person_names WHERE vault_id = $1 AND person_id = ANY($2::uuid[]) ORDER BY is_primary DESC`,
        [vaultId, personIds],
      );
      const relRes = await client.query(
        `SELECT id, vault_id, version_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status
         FROM relationships WHERE vault_id = $1 AND from_person_id = ANY($2::uuid[]) AND to_person_id = ANY($2::uuid[])`,
        [vaultId, personIds],
      );

      const namesByPerson = new Map<string, typeof namesRes.rows>();
      for (const n of namesRes.rows) {
        const list = namesByPerson.get(n.person_id) ?? [];
        list.push(n);
        namesByPerson.set(n.person_id, list);
      }

      const persons = personsRes.rows.map((p) => {
        const pNames = namesByPerson.get(p.id) ?? [];
        const primaryName = pNames.find((n) => n.is_primary)?.full_name ?? pNames[0]?.full_name ?? 'Historical Figure';
        return { ...p, display_name: primaryName, names: pNames };
      });

      const anchor = anchorPersonId ?? persons[0]?.id;
      const kinshipBadges = anchor
        ? resolveAllFromAnchor({ persons, relationships: relRes.rows, relativeAges: [] }, anchor, {
            terminologyPack: vault.terminology_pack as TerminologyPackId,
            dialectOverrides: vault.dialect_overrides ?? {},
            displayQualifierMode: vault.display_qualifier_mode as DisplayQualifierMode,
          })
        : {};

      return { vault, persons, relationships: relRes.rows, anchorPersonId: anchor ?? null, kinshipBadges };
    });

    if (data === null) return reply.code(404).send({ error: 'VAULT_NOT_FOUND' });
    if (data === 'PRIVATE_ONLY') {
      return reply.code(401).send({ error: 'UNAUTHORIZED', message: 'This private vault requires sign-in.' });
    }
    return reply.send(data);
  });

  registerAuthRoutes(app, pool, config);
  registerVaultRoutes(app, pool, config);
  registerMemoryAndTimelineRoutes(app, pool, config);
  registerGovernanceRoutes(app, pool, config);
  registerIndiaHeritageRoutes(app);

  return app;
}

import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { z } from 'zod';
import { ConsentRecordInputSchema, TakedownRequestInputSchema } from '@proudlineage/contracts';
import { exportVaultToGedzip, parseGedcomInput } from '@proudlineage/gedcom';
import { resolveKinship } from '@proudlineage/kinship-engine';
import type { AppConfig } from '../config.js';
import { withSystemTransaction, withVaultTransaction } from '../db.js';
import { requireAuth, requireVaultRole, requireWritableVault } from '../middleware.js';
import { recordComplianceAuditLog, sha256Hex, timingSafeHexEqual, verifyStripeWebhookSignature } from '../security.js';

const CreateInviteSchema = z.object({
  target_person_id: z.string().uuid(),
  inviter_person_id: z.string().uuid().optional(),
  role: z.enum(['EDITOR', 'CONTRIBUTOR', 'VIEWER']).default('CONTRIBUTOR'),
  branch_scope: z.enum(['ALL', 'BRANCH_ONLY']).default('ALL'),
  branch_root_person_id: z.string().uuid().optional(),
  consented_voice_memory_id: z.string().uuid().optional(),
  hop_depth: z.number().int().min(0).max(5).default(0),
});

const GedcomImportSchema = z.object({
  filename: z.string().min(1),
  base64_content: z.string().min(4),
});

const SuccessorSchema = z.object({
  successor_name: z.string().min(2).max(160),
  successor_contact: z.string().min(3).max(160),
});

const CheckoutSchema = z.object({
  tier: z.enum([
    'INDIVIDUAL',
    'HOUSEHOLD_VAULT',
    'ADDON_VOICE_120',
    'ADDON_STORAGE_250',
    'PRINT_HARDCOVER_BOOK',
    'PRINT_FAN_POSTER',
    'ADDON_PRO_TOOLS',
    'ADDON_PHOTO_RESTORE',
    'GIFT_HOUSEHOLD_VAULT',
  ]),
  market: z.enum(['IN', 'GL']),
  provider: z.enum(['RAZORPAY', 'STRIPE']),
  dedication_note: z.string().max(300).optional(),
  recipient_contact: z.string().max(160).optional(),
});

async function fulfillBillingOrder(
  pool: pg.Pool,
  vaultId: string,
  tier: string,
  market: 'IN' | 'GL',
  notes?: { dedication_note?: string; recipient_contact?: string },
  webhookEventId?: string,
): Promise<void> {
  await withSystemTransaction(pool, async (client) => {
    // Payment providers retry webhooks; claim the event atomically with fulfillment
    // so addon quotas / print orders / vouchers are never granted twice.
    if (webhookEventId) {
      const claim = await client.query(
        `INSERT INTO idempotency_keys (key, method, path, user_id, status_code, response_body)
         VALUES ($1, 'POST', 'billing/webhook', NULL, 200, '{"received":true}'::jsonb)
         ON CONFLICT (key, method, path) DO NOTHING
         RETURNING key`,
        [`billing-webhook:${webhookEventId}`],
      );
      if ((claim.rowCount ?? 0) === 0) return;
    }
    if (tier === 'ADDON_VOICE_120') {
      await client.query(`UPDATE vaults SET ai_minutes_quota = ai_minutes_quota + 120 WHERE id = $1`, [vaultId]);
    } else if (tier === 'ADDON_STORAGE_250') {
      await recordComplianceAuditLog(client, {
        vaultId,
        action: 'ADDON_STORAGE_250_GRANTED',
        resourceType: 'BILLING_ORDER',
        resourceId: vaultId,
        metadata: { market, gb: 250 },
      });
    } else if (tier === 'ADDON_PRO_TOOLS') {
      await recordComplianceAuditLog(client, {
        vaultId,
        action: 'ADDON_PRO_TOOLS_GRANTED',
        resourceType: 'BILLING_ORDER',
        resourceId: vaultId,
        metadata: { market },
      });
    } else if (tier === 'ADDON_PHOTO_RESTORE') {
      await recordComplianceAuditLog(client, {
        vaultId,
        action: 'ADDON_PHOTO_RESTORE_GRANTED',
        resourceType: 'BILLING_ORDER',
        resourceId: vaultId,
        metadata: { market, credits: 10 },
      });
    } else if (tier === 'PRINT_HARDCOVER_BOOK' || tier === 'PRINT_FAN_POSTER') {
      const prefix = tier === 'PRINT_FAN_POSTER' ? 'PL-POSTER' : 'PL-BOOK';
      const orderId = `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      await recordComplianceAuditLog(client, {
        vaultId,
        action: tier === 'PRINT_FAN_POSTER' ? 'PRINT_FAN_POSTER_ORDERED' : 'PRINT_HARDCOVER_BOOK_ORDERED',
        resourceType: 'PRINT_ORDER',
        resourceId: orderId,
        metadata: { market, dedication_note: notes?.dedication_note ?? '' },
      });
      await client.query(
        `INSERT INTO domain_outbox (vault_id, idempotency_key, job_type, payload)
         VALUES ($1, $2, 'PRINT_BOOK_FULFILLMENT', $3::jsonb)
         ON CONFLICT (idempotency_key) DO NOTHING`,
        [vaultId, `PRINT_ORDER:${orderId}`, JSON.stringify({ orderId, tier, vaultId, dedicationNote: notes?.dedication_note ?? '' })],
      );
    } else if (tier === 'GIFT_HOUSEHOLD_VAULT') {
      const code = `PL-GIFT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      await recordComplianceAuditLog(client, {
        vaultId,
        action: 'GIFT_VOUCHER_ISSUED',
        resourceType: 'GIFT_VOUCHER',
        resourceId: code,
        metadata: { market, recipient_contact: notes?.recipient_contact ?? '' },
      });
    } else {
      await client.query(
        `UPDATE vaults
         SET subscription_tier = $2,
             subscription_status = 'ACTIVE',
             billing_market = $3,
             ai_minutes_quota = GREATEST(ai_minutes_quota, 120)
         WHERE id = $1`,
        [vaultId, tier === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'HOUSEHOLD_VAULT', market],
      );
    }
  });
}

export function registerGovernanceRoutes(app: FastifyInstance, pool: pg.Pool, config: AppConfig) {
  const auth = requireAuth(config);

  // -------------------------------------------------------------------------
  // Multi-Hop Family Invites & Zero-Install Preview
  // -------------------------------------------------------------------------
  app.post(
    '/v1/vaults/:vaultId/invites',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = CreateInviteSchema.parse(request.body);
      const rawToken = crypto.randomBytes(24).toString('base64url');
      const tokenHash = sha256Hex(rawToken);

      const invite = await withVaultTransaction(pool, ctx, async (client) => {
        const quotaRes = await client.query<{ subscription_tier: string; invite_count: string }>(
          `SELECT v.subscription_tier,
                  (SELECT COUNT(*)::text FROM invites i WHERE i.vault_id = v.id) AS invite_count
           FROM vaults v WHERE v.id = $1`,
          [ctx.vaultId],
        );
        const tier = quotaRes.rows[0]?.subscription_tier ?? 'FREE';
        const inviteCount = Number(quotaRes.rows[0]?.invite_count ?? 0);
        if (tier === 'FREE' && inviteCount >= 5) {
          return { quotaExceeded: true as const, limit: 5, current: inviteCount };
        }

        let kinshipPreview: unknown = {};
        if (body.inviter_person_id) {
          const persons = (await client.query(`SELECT id, gender, birth_date::text, birth_order_ordinal FROM persons`)).rows;
          const relationships = (
            await client.query(`SELECT id, graph_domain, rel_type, from_person_id, to_person_id, historical_status FROM relationships`)
          ).rows;
          const relativeAges = (
            await client.query(`SELECT older_person_id, younger_person_id FROM relative_age_assertions WHERE status = 'ACCEPTED'`)
          ).rows;
          kinshipPreview = resolveKinship(
            { persons, relationships, relativeAges },
            body.target_person_id,
            body.inviter_person_id,
          );
        }

        const res = await client.query(
          `INSERT INTO invites (
             vault_id, target_person_id, inviter_person_id, inviter_user_id, token_hash,
             role, branch_scope, branch_root_person_id, consented_voice_memory_id,
             computed_kinship_preview, hop_depth, expires_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, NOW() + INTERVAL '30 days')
           RETURNING id, vault_id, target_person_id, role, branch_scope, hop_depth, expires_at`,
          [
            ctx.vaultId,
            body.target_person_id,
            body.inviter_person_id ?? null,
            ctx.userId,
            tokenHash,
            body.role,
            body.branch_scope,
            body.branch_root_person_id ?? null,
            body.consented_voice_memory_id ?? null,
            JSON.stringify(kinshipPreview),
            body.hop_depth,
          ],
        );

        await client.query(
          `INSERT INTO telemetry_events (vault_id, user_id, event_name, properties)
           VALUES ($1, $2, 'INVITE_SENT', $3::jsonb)`,
          [ctx.vaultId, ctx.userId, JSON.stringify({ hop_depth: body.hop_depth })],
        );

        return { quotaExceeded: false as const, row: res.rows[0] };
      });

      if (invite.quotaExceeded) {
        return reply.code(402).send({
          error: 'QUOTA_EXCEEDED',
          quota_type: 'INVITES',
          limit: invite.limit,
          current: invite.current,
          upgrade_tier: 'HOUSEHOLD_VAULT',
          message: 'Free Core includes up to 5 invitations. Upgrade to Household Vault to invite the whole family.',
        });
      }

      return reply.code(201).send({
        invite: invite.row,
        invite_url: `${config.appBaseUrl}/invite/${rawToken}`,
        raw_token: rawToken,
      });
    },
  );

  // Zero-Install Mobile-Web Invite Preview (No login required to preview node, kinship & elder clip)
  app.get('/v1/invites/:token', async (request, reply) => {
    const { token } = request.params as { token: string };
    const tokenHash = sha256Hex(token);

    const preview = await withSystemTransaction(pool, async (client) => {
      const res = await client.query(
        `SELECT i.id, i.vault_id, i.target_person_id, i.role, i.branch_scope, i.computed_kinship_preview,
                i.claimed_at, i.expires_at, v.name AS vault_name,
                inv_u.display_name AS inviter_name,
                pn.full_name AS target_person_name,
                vm.id AS voice_memory_id, vm.prompt_text AS voice_prompt, vm.duration_ms AS voice_duration_ms
         FROM invites i
         JOIN vaults v ON v.id = i.vault_id
         JOIN users inv_u ON inv_u.id = i.inviter_user_id
         LEFT JOIN person_names pn ON pn.person_id = i.target_person_id AND pn.is_primary = TRUE
         LEFT JOIN voice_memories vm ON vm.id = i.consented_voice_memory_id AND vm.revoked_at IS NULL
         WHERE i.token_hash = $1 AND i.expires_at > NOW()`,
        [tokenHash],
      );
      return res.rows[0] ?? null;
    });

    if (!preview) {
      return reply.code(404).send({ error: 'INVITE_NOT_FOUND_OR_EXPIRED' });
    }
    return reply.send({ preview });
  });

  app.post('/v1/invites/:token/claim', { preHandler: [auth] }, async (request, reply) => {
    const { token } = request.params as { token: string };
    const userId = request.authUser!.sub;
    const tokenHash = sha256Hex(token);

    const claimed = await withSystemTransaction(pool, async (client) => {
      const invRes = await client.query(
        `SELECT * FROM invites WHERE token_hash = $1 AND claimed_at IS NULL AND expires_at > NOW() FOR UPDATE`,
        [tokenHash],
      );
      if (invRes.rowCount === 0) return null;
      const inv = invRes.rows[0];

      await client.query(`UPDATE invites SET claimed_at = NOW(), claimed_by_user_id = $2 WHERE id = $1`, [
        inv.id,
        userId,
      ]);
      await client.query(`UPDATE persons SET claimed_by_user_id = $2 WHERE id = $1`, [inv.target_person_id, userId]);
      await client.query(
        `INSERT INTO vault_members (vault_id, user_id, role, branch_scope, branch_root_person_id, person_id, invited_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (vault_id, user_id) DO NOTHING`,
        [
          inv.vault_id,
          userId,
          inv.role,
          inv.branch_scope,
          inv.branch_root_person_id,
          inv.target_person_id,
          inv.inviter_user_id,
        ],
      );
      await client.query(
        `INSERT INTO telemetry_events (vault_id, user_id, event_name, properties)
         VALUES ($1, $2, 'INVITE_CLAIMED', $3::jsonb)`,
        [inv.vault_id, userId, JSON.stringify({ hop_depth: inv.hop_depth })],
      );
      return inv;
    });

    if (!claimed) return reply.code(404).send({ error: 'INVITE_UNAVAILABLE' });
    return reply.send({ claimed: true, vault_id: claimed.vault_id, person_id: claimed.target_person_id });
  });

  // -------------------------------------------------------------------------
  // Staged GEDCOM 7.0 / 5.5.1 Import & .gdz Export
  // -------------------------------------------------------------------------
  app.post(
    '/v1/vaults/:vaultId/gedcom/import',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = GedcomImportSchema.parse(request.body);
      const bytes = Buffer.from(body.base64_content, 'base64');
      const parsed = await parseGedcomInput(bytes, body.filename);

      // Call Python AI Worker Splink 4 deduplication against existing vault members (optional)
      const dedupCandidates: Record<string, { matched_person_id: string; match_probability: number }> = {};
      if (config.aiWorkerUrl) {
      try {
        const existingPersons = await withVaultTransaction(pool, ctx, async (client) => {
          const res = await client.query(
            `SELECT p.id, p.birth_date::text, p.gender, pn.full_name
             FROM persons p
             LEFT JOIN person_names pn ON pn.person_id = p.id AND pn.is_primary = TRUE`,
          );
          return res.rows;
        });

        const workerResp = await fetch(`${config.aiWorkerUrl}/v1/linkage/deduplicate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-worker-secret': config.aiWorkerSharedSecret,
          },
          body: JSON.stringify({
            existing_persons: existingPersons,
            staged_individuals: parsed.individuals.map((i) => ({
              xref: i.xref,
              full_name: i.names[0]?.full_name ?? '',
              birth_date: i.birth_date ?? null,
              gender: i.gender,
            })),
          }),
        });
        if (workerResp.ok) {
          const workerData = (await workerResp.json()) as {
            matches: Array<{ xref: string; matched_person_id: string; probability: number }>;
          };
          for (const m of workerData.matches ?? []) {
            dedupCandidates[m.xref] = { matched_person_id: m.matched_person_id, match_probability: m.probability };
          }
        }
      } catch {
        // Worker unreachable: stage cleanly with CREATE_NEW and surface warning
        parsed.warnings.push('Splink 4 worker unavailable during staging; manual merge preview available.');
      }
      }

      const batch = await withVaultTransaction(pool, ctx, async (client) => {
        const bRes = await client.query(
          `INSERT INTO gedcom_import_batches (vault_id, uploaded_by, source_filename, gedcom_version, status, validation_warnings, summary)
           VALUES ($1, $2, $3, $4, 'DEDUP_READY', $5::jsonb, $6::jsonb)
           RETURNING *`,
          [
            ctx.vaultId,
            ctx.userId,
            body.filename,
            parsed.sourceVersion,
            JSON.stringify(parsed.warnings),
            JSON.stringify({ individuals: parsed.individuals.length, families: parsed.families.length }),
          ],
        );
        const batchRow = bRes.rows[0];

        for (const ind of parsed.individuals) {
          const dup = dedupCandidates[ind.xref];
          await client.query(
            `INSERT INTO gedcom_staging_records (batch_id, vault_id, xref_id, record_type, parsed_payload, matched_person_id, match_probability, resolution_action)
             VALUES ($1, $2, $3, 'INDI', $4::jsonb, $5, $6, $7)`,
            [
              batchRow.id,
              ctx.vaultId,
              ind.xref,
              JSON.stringify(ind),
              dup?.matched_person_id ?? null,
              dup?.match_probability ?? null,
              dup ? 'MERGE_EXISTING' : 'CREATE_NEW',
            ],
          );
        }

        for (const fam of parsed.families) {
          await client.query(
            `INSERT INTO gedcom_staging_records (batch_id, vault_id, xref_id, record_type, parsed_payload)
             VALUES ($1, $2, $3, 'FAM', $4::jsonb)`,
            [batchRow.id, ctx.vaultId, fam.xref, JSON.stringify(fam)],
          );
        }

        return batchRow;
      });

      return reply.code(201).send({ batch, parsed_preview: parsed, dedup_matches: dedupCandidates });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/gedcom/import/:batchId/commit',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { batchId } = request.params as { batchId: string };

      const summary = await withVaultTransaction(pool, ctx, async (client) => {
        const batchRes = await client.query<{ status: string }>(
          `SELECT status FROM gedcom_import_batches WHERE id = $1 AND vault_id = $2 FOR UPDATE`,
          [batchId, ctx.vaultId],
        );
        if (batchRes.rowCount === 0) return { notFound: true as const };
        if (batchRes.rows[0].status !== 'DEDUP_READY') return { alreadyCommitted: true as const };

        const records = (
          await client.query(
            `SELECT * FROM gedcom_staging_records WHERE batch_id = $1 AND vault_id = $2`,
            [batchId, ctx.vaultId],
          )
        ).rows;

        const xrefToPersonId = new Map<string, string>();
        let createdCount = 0;

        for (const rec of records.filter((r) => r.record_type === 'INDI')) {
          if (rec.resolution_action === 'SKIP') continue;
          if (rec.resolution_action === 'MERGE_EXISTING' && rec.matched_person_id) {
            xrefToPersonId.set(rec.xref_id, rec.matched_person_id);
            continue;
          }
          const ind = rec.parsed_payload;
          const pRes = await client.query<{ id: string }>(
            `INSERT INTO persons (vault_id, gender, living_status, privacy_class, birth_date, birth_date_qualifier, birth_date_phrase, death_date, created_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING id`,
            [
              ctx.vaultId,
              ind.gender,
              ind.living_status,
              ind.privacy_class,
              ind.birth_date ?? null,
              ind.birth_date_qualifier ?? 'EXACT',
              ind.birth_date_phrase ?? null,
              ind.death_date ?? null,
              ctx.userId,
            ],
          );
          const pid = pRes.rows[0].id;
          xrefToPersonId.set(rec.xref_id, pid);
          createdCount++;

          for (const nm of ind.names ?? []) {
            await client.query(
              `INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, given_name, surname, is_primary)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [ctx.vaultId, pid, nm.name_type, nm.lang_script, nm.full_name, nm.given_name ?? null, nm.surname ?? null, Boolean(nm.is_primary)],
            );
          }
        }

        let relCount = 0;
        for (const rec of records.filter((r) => r.record_type === 'FAM')) {
          const fam = rec.parsed_payload;
          const hId = fam.husbandXref ? xrefToPersonId.get(fam.husbandXref) : undefined;
          const wId = fam.wifeXref ? xrefToPersonId.get(fam.wifeXref) : undefined;
          if (hId && wId) {
            const [a, b] = hId < wId ? [hId, wId] : [wId, hId];
            await client.query(
              `INSERT INTO relationships (vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
               VALUES ($1, 'PARTNERSHIP', 'SPOUSE_OF', $2, $3, $4, $5)`,
              [ctx.vaultId, a, b, fam.divorced ? 'ENDED_DIVORCE' : 'ACTIVE', ctx.userId],
            );
            relCount++;
          }
          for (const ch of fam.children ?? []) {
            const cid = xrefToPersonId.get(ch.childXref);
            if (!cid) continue;
            const domain = ch.relType === 'BIO_PARENT_OF' ? 'BIO_PARENTAGE' : 'LEGAL_SOCIAL';
            for (const pId of [hId, wId].filter(Boolean) as string[]) {
              await client.query(
                `INSERT INTO relationships (vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
                 VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6)`,
                [ctx.vaultId, domain, ch.relType, pId, cid, ctx.userId],
              );
              relCount++;
            }
          }
        }

        await client.query(
          `UPDATE gedcom_import_batches SET status = 'COMMITTED', committed_at = NOW() WHERE id = $1`,
          [batchId],
        );
        await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [ctx.vaultId]);
        return { created_persons: createdCount, created_relationships: relCount };
      });

      if ('notFound' in summary) return reply.code(404).send({ error: 'IMPORT_BATCH_NOT_FOUND' });
      if ('alreadyCommitted' in summary) {
        return reply.code(409).send({ error: 'IMPORT_ALREADY_COMMITTED', message: 'This import batch has already been committed.' });
      }
      return reply.send({ committed: true, summary });
    },
  );

  app.get(
    '/v1/vaults/:vaultId/gedcom/export',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const payload = await withVaultTransaction(pool, ctx, async (client) => {
        const vault = (await client.query(`SELECT id, name FROM vaults WHERE id = $1`, [ctx.vaultId])).rows[0];
        const personsRaw = (
          await client.query(`SELECT id, gender, living_status, privacy_class, birth_date::text, death_date::text FROM persons`)
        ).rows;
        const namesRaw = (await client.query(`SELECT * FROM person_names`)).rows;
        const relationships = (await client.query(`SELECT * FROM relationships`)).rows;
        const assertions = (await client.query(`SELECT * FROM assertions`)).rows;

        const persons = personsRaw.map((p) => ({
          ...p,
          names: namesRaw.filter((n) => n.person_id === p.id),
        }));

        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'GEDCOM_EXPORTED',
          resourceType: 'VAULT',
          resourceId: ctx.vaultId,
          ipAddress: request.ip,
        });

        return { vaultId: vault.id, vaultName: vault.name, persons, relationships, assertions };
      });

      const { gedzipBuffer } = await exportVaultToGedzip(payload);
      reply.header('Content-Type', 'application/octet-stream');
      reply.header('Content-Disposition', `attachment; filename="proudlineage-${ctx.vaultId}.gdz"`);
      return reply.send(Buffer.from(gedzipBuffer));
    },
  );

  // -------------------------------------------------------------------------
  // Privacy, DSAR Cryptographic Erasure + Structural Tombstoning & Successor
  // -------------------------------------------------------------------------
  app.get(
    '/v1/vaults/:vaultId/privacy/dsar/export',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      return withVaultTransaction(pool, ctx, async (client) => {
        const persons = (await client.query(`SELECT * FROM persons`)).rows;
        const names = (await client.query(`SELECT * FROM person_names`)).rows;
        const assertions = (await client.query(`SELECT * FROM assertions`)).rows;
        const consents = (await client.query(`SELECT * FROM consents WHERE vault_id = $1`, [ctx.vaultId])).rows;
        return { exported_at: new Date().toISOString(), vault_id: ctx.vaultId, persons, names, assertions, consents };
      });
    },
  );

  // Cryptographic Erasure + Structural Tombstoning (Compliance Domain #5)
  // Purges PII from primary DB while preserving graph connectivity via "Private Relative [Removed]"
  app.post(
    '/v1/vaults/:vaultId/privacy/dsar/erase/:personId',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { personId } = request.params as { personId: string };

      await withVaultTransaction(pool, ctx, async (client) => {
        await client.query(
          `UPDATE persons
           SET birth_date = NULL, birth_date_phrase = NULL, death_date = NULL, death_date_phrase = NULL,
               hometown = NULL, privacy_class = 'ONLY_ME', tombstoned_at = NOW(), updated_at = NOW()
           WHERE id = $1 AND vault_id = $2`,
          [personId, ctx.vaultId],
        );
        await client.query(`DELETE FROM person_names WHERE person_id = $1 AND vault_id = $2`, [personId, ctx.vaultId]);
        await client.query(
          `INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
           VALUES ($1, $2, 'BIRTH', 'en', 'Private Relative [Removed]', TRUE)`,
          [ctx.vaultId, personId],
        );
        await client.query(
          `UPDATE voice_memories SET revoked_at = NOW(), transcript_status = 'REVOKED', transcript_text = NULL
           WHERE person_id = $1 AND vault_id = $2`,
          [personId, ctx.vaultId],
        );
        await client.query(`DELETE FROM life_events WHERE person_id = $1 AND vault_id = $2`, [personId, ctx.vaultId]);
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'CRYPTOGRAPHIC_ERASURE_TOMBSTONED',
          resourceType: 'PERSON',
          resourceId: personId,
          ipAddress: request.ip,
        });
      });

      return reply.send({ erased: true, tombstoned_label: 'Private Relative [Removed]', person_id: personId });
    },
  );

  // DPDP Act Section 14 / Rule 14(4) Vault Successor Nomination
  app.post(
    '/v1/vaults/:vaultId/successor',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = SuccessorSchema.parse(request.body);
      const nom = await withSystemTransaction(pool, async (client) => {
        const res = await client.query(
          `INSERT INTO vault_successors (vault_id, nominated_by_user_id, successor_name, successor_contact)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [ctx.vaultId, ctx.userId, body.successor_name, body.successor_contact],
        );
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'VAULT_SUCCESSOR_NOMINATED',
          resourceType: 'VAULT_SUCCESSOR',
          resourceId: res.rows[0].id,
          ipAddress: request.ip,
        });
        return res.rows[0];
      });
      return reply.code(201).send({ successor: nom });
    },
  );

  // DPDP Act Rule 14(4) Bereavement / Planned Ownership Transfer to Nominated Successor
  app.post(
    '/v1/vaults/:vaultId/successor/:successorId/transfer',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { successorId } = request.params as { successorId: string };
      const body = z.object({ successor_user_id: z.string().uuid() }).parse(request.body);

      const transferred = await withSystemTransaction(pool, async (client) => {
        const sRes = await client.query(
          `UPDATE vault_successors
           SET status = 'TRANSFERRED',
               successor_user_id = $3,
               transfer_initiated_at = COALESCE(transfer_initiated_at, NOW()),
               transferred_at = NOW()
           WHERE id = $1 AND vault_id = $2 AND status IN ('ACTIVE', 'PENDING_TRANSFER')
           RETURNING *`,
          [successorId, ctx.vaultId, body.successor_user_id],
        );
        if (sRes.rowCount === 0) return null;

        await client.query(
          `INSERT INTO vault_members (vault_id, user_id, role, branch_scope, invited_by)
           VALUES ($1, $2, 'STEWARD', 'ALL', $3)
           ON CONFLICT (vault_id, user_id) DO UPDATE SET role = 'STEWARD', branch_scope = 'ALL'`,
          [ctx.vaultId, body.successor_user_id, ctx.userId],
        );

        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'VAULT_OWNERSHIP_TRANSFERRED',
          resourceType: 'VAULT_SUCCESSOR',
          resourceId: successorId,
          ipAddress: request.ip,
          metadata: { successor_user_id: body.successor_user_id },
        });
        return sRes.rows[0];
      });

      if (!transferred) return reply.code(404).send({ error: 'SUCCESSOR_NOT_FOUND' });
      return reply.send({ successor: transferred });
    },
  );

  // Public "Remove First, Resolve Later" Takedown Portal (24h ack / 72h resolve SLA)
  app.post('/v1/takedown', async (request, reply) => {
    const body = TakedownRequestInputSchema.parse(request.body);
    const ticket = await withSystemTransaction(pool, async (client) => {
      const res = await client.query(
        `INSERT INTO takedown_requests (vault_id, person_id, claimant_name, claimant_contact, relationship_claim, request_type, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, status, acknowledged_at, sla_due_at`,
        [
          body.vault_id ?? null,
          body.person_id ?? null,
          body.claimant_name,
          body.claimant_contact,
          body.relationship_claim ?? null,
          body.request_type,
          body.notes ?? null,
        ],
      );
      if (body.person_id) {
        // Immediate fail-closed suppression ("Remove First, Resolve Later").
        // When a vault is supplied, never let a request mutate a person outside that vault.
        if (body.vault_id) {
          await client.query(`UPDATE persons SET privacy_class = 'ONLY_ME' WHERE id = $1 AND vault_id = $2`, [
            body.person_id,
            body.vault_id,
          ]);
        } else {
          await client.query(`UPDATE persons SET privacy_class = 'ONLY_ME' WHERE id = $1`, [body.person_id]);
        }
      }
      await recordComplianceAuditLog(client, {
        vaultId: body.vault_id ?? null,
        action: 'PUBLIC_TAKEDOWN_FILED',
        resourceType: 'TAKEDOWN',
        resourceId: res.rows[0].id,
        ipAddress: request.ip,
      });
      return res.rows[0];
    });
    return reply.code(201).send({ ticket });
  });

  app.patch('/v1/takedown/:ticketId', { preHandler: [auth] }, async (request, reply) => {
    const { ticketId } = request.params as { ticketId: string };
    const body = z
      .object({
        status: z.enum(['IN_REVIEW', 'RESOLVED_ERASED', 'RESOLVED_SUPPRESSED', 'REJECTED']),
        notes: z.string().max(2000).optional(),
      })
      .parse(request.body);

    const updated = await withSystemTransaction(pool, async (client) => {
      const existing = await client.query<{ id: string; vault_id: string | null; person_id: string | null }>(
        `SELECT id, vault_id, person_id FROM takedown_requests WHERE id = $1`,
        [ticketId],
      );
      if (existing.rowCount === 0) return { notFound: true as const };

      const row = existing.rows[0];
      // Tickets without a vault cannot be authorized against vault membership,
      // so never allow an arbitrary authenticated user to resolve them.
      if (!row.vault_id) {
        return { forbidden: true as const };
      }
      {
        const roleCheck = await client.query<{ role: string }>(
          `SELECT role FROM vault_members WHERE vault_id = $1 AND user_id = $2`,
          [row.vault_id, request.authUser!.sub],
        );
        if (roleCheck.rowCount === 0 || roleCheck.rows[0].role !== 'STEWARD') {
          return { forbidden: true as const };
        }
      }

      const resolvedStatuses = ['RESOLVED_ERASED', 'RESOLVED_SUPPRESSED', 'REJECTED'];
      const res = await client.query(
        `UPDATE takedown_requests
         SET status = $2,
             notes = COALESCE($3, notes),
             resolved_at = CASE WHEN $2 = ANY($4::text[]) THEN NOW() ELSE resolved_at END
         WHERE id = $1
         RETURNING *`,
        [ticketId, body.status, body.notes ?? null, resolvedStatuses],
      );

      await recordComplianceAuditLog(client, {
        vaultId: row.vault_id,
        actorUserId: request.authUser!.sub,
        action: `TAKEDOWN_${body.status}`,
        resourceType: 'TAKEDOWN',
        resourceId: ticketId,
        ipAddress: request.ip,
      });

      return { ticket: res.rows[0] };
    });

    if ('notFound' in updated) return reply.code(404).send({ error: 'TAKEDOWN_NOT_FOUND' });
    if ('forbidden' in updated) return reply.code(403).send({ error: 'FORBIDDEN' });
    return reply.send({ ticket: updated.ticket });
  });

  app.post(
    '/v1/vaults/:vaultId/consents',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const vaultId = ctx.vaultId;
    const body = ConsentRecordInputSchema.parse(request.body);
    const row = await withSystemTransaction(pool, async (client) => {
      const res = await client.query(
        `INSERT INTO consents (user_id, vault_id, purpose, granted, policy_version, notice_locale, ip_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          request.authUser!.sub,
          vaultId,
          body.purpose,
          body.granted,
          body.policy_version,
          body.notice_locale,
          sha256Hex(request.ip),
        ],
      );
      return res.rows[0];
    });
    return reply.code(201).send({ consent: row });
  });

  // -------------------------------------------------------------------------
  // Billing (Razorpay ₹1,999 UPI Zero-MDR Web Checkout & Stripe $89 NRI)
  // -------------------------------------------------------------------------
  app.get(
    '/v1/vaults/:vaultId/billing/status',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const info = await withSystemTransaction(pool, async (client) => {
        const res = await client.query<{
          subscription_tier: string;
          subscription_status: string;
          billing_market: string;
          ai_minutes_quota: number;
          ai_minutes_used: number;
          person_count: string;
          invite_count: string;
          editor_count: string;
          storage_addons: string;
          book_orders: string;
        }>(
          `SELECT v.subscription_tier, v.subscription_status, v.billing_market,
                  v.ai_minutes_quota, v.ai_minutes_used,
                  (SELECT COUNT(*)::text FROM persons p WHERE p.vault_id = v.id AND p.merged_into_person_id IS NULL) AS person_count,
                  (SELECT COUNT(*)::text FROM invites i WHERE i.vault_id = v.id) AS invite_count,
                  (SELECT COUNT(*)::text FROM vault_members vm WHERE vm.vault_id = v.id AND vm.role IN ('STEWARD', 'EDITOR')) AS editor_count,
                  (SELECT COUNT(*)::text FROM audit_logs al WHERE al.vault_id = v.id AND al.action = 'ADDON_STORAGE_250_GRANTED') AS storage_addons,
                  (SELECT COUNT(*)::text FROM audit_logs al WHERE al.vault_id = v.id AND al.action = 'PRINT_HARDCOVER_BOOK_ORDERED') AS book_orders
           FROM vaults v WHERE v.id = $1`,
          [ctx.vaultId],
        );
        return res.rows[0] ?? null;
      });
      if (!info) return reply.code(404).send({ error: 'VAULT_NOT_FOUND' });
      const isFree = info.subscription_tier === 'FREE';
      const effectiveAiQuota = isFree ? Math.max(info.ai_minutes_quota, 5) : info.ai_minutes_quota;
      const baseStorageGb = info.subscription_tier === 'HOUSEHOLD_VAULT' ? 50 : info.subscription_tier === 'INDIVIDUAL' ? 10 : 1;
      return reply.send({
        tier: info.subscription_tier,
        status: info.subscription_status,
        market: info.billing_market,
        person_count: Number(info.person_count),
        person_limit: isFree ? 75 : null,
        invite_count: Number(info.invite_count),
        invite_limit: isFree ? 5 : null,
        editor_count: Number(info.editor_count),
        editor_limit: isFree ? 1 : info.subscription_tier === 'HOUSEHOLD_VAULT' ? 6 : 2,
        storage_limit_gb: baseStorageGb + Number(info.storage_addons) * 250,
        book_orders_count: Number(info.book_orders),
        ai_minutes_used: info.ai_minutes_used,
        ai_minutes_quota: effectiveAiQuota,
        providers: {
          razorpay_configured: Boolean(config.razorpayKeyId && config.razorpayKeySecret),
          stripe_configured: Boolean(config.stripeSecretKey),
        },
        catalog: {
          HOUSEHOLD_VAULT: { inr: 1999, usd: 89, billing: 'year' },
          INDIVIDUAL: { inr: 1199, usd: 59, billing: 'year' },
          ADDON_VOICE_120: { inr: 299, usd: 9.99, billing: 'one_time' },
          ADDON_STORAGE_250: { inr: 499, usd: 14.99, billing: 'year' },
          ADDON_PRO_TOOLS: { inr: 499, usd: 14.99, billing: 'year' },
          ADDON_PHOTO_RESTORE: { inr: 199, usd: 4.99, billing: 'one_time' },
          PRINT_HARDCOVER_BOOK: { inr: 1499, usd: 49, billing: 'one_time' },
          PRINT_FAN_POSTER: { inr: 699, usd: 29, billing: 'one_time' },
          GIFT_HOUSEHOLD_VAULT: { inr: 1999, usd: 89, billing: 'gift' },
        },
      });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/billing/redeem-gift',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { code } = z.object({ code: z.string().min(6).max(40) }).parse(request.body);
      const normalized = code.trim().toUpperCase();

      const outcome = await withSystemTransaction(pool, async (client) => {
        // Serialize concurrent redemptions of the same gift code.
        await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`gift:${normalized}`]);
        const issued = await client.query<{ id: string }>(
          `SELECT id FROM audit_logs WHERE action = 'GIFT_VOUCHER_ISSUED' AND resource_id = $1 LIMIT 1`,
          [normalized],
        );
        if (issued.rowCount === 0) return { invalid: true as const };
        const used = await client.query<{ id: string }>(
          `SELECT id FROM audit_logs WHERE action = 'GIFT_VOUCHER_REDEEMED' AND resource_id = $1 LIMIT 1`,
          [normalized],
        );
        if ((used.rowCount ?? 0) > 0) return { alreadyUsed: true as const };

        await client.query(
          `UPDATE vaults
           SET subscription_tier = 'HOUSEHOLD_VAULT',
               subscription_status = 'ACTIVE',
               ai_minutes_quota = GREATEST(ai_minutes_quota, 120)
           WHERE id = $1`,
          [ctx.vaultId],
        );
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'GIFT_VOUCHER_REDEEMED',
          resourceType: 'GIFT_VOUCHER',
          resourceId: normalized,
          ipAddress: request.ip,
        });
        return { redeemed: true as const };
      });

      if ('invalid' in outcome) return reply.code(404).send({ error: 'INVALID_GIFT_CODE', message: 'Gift code not found.' });
      if ('alreadyUsed' in outcome) return reply.code(409).send({ error: 'GIFT_ALREADY_REDEEMED', message: 'This gift code was already claimed.' });
      return reply.send({ redeemed: true, tier: 'HOUSEHOLD_VAULT', ai_minutes_quota: 120 });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/billing/checkout',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = CheckoutSchema.parse(request.body);

      if (body.provider === 'RAZORPAY') {
        if (!config.razorpayKeyId || !config.razorpayKeySecret) {
          return reply.code(503).send({
            error: 'RAZORPAY_NOT_CONFIGURED',
            message: 'Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to launch live UPI checkout.',
          });
        }
        // ₹1,999 sits ₹1 below NPCI's ₹2,000 P2M UPI MDR threshold
        const amountMap: Record<typeof body.tier, number> = {
          HOUSEHOLD_VAULT: 199_900,
          INDIVIDUAL: 119_900,
          ADDON_VOICE_120: 29_900,
          ADDON_STORAGE_250: 49_900,
          ADDON_PRO_TOOLS: 49_900,
          ADDON_PHOTO_RESTORE: 19_900,
          PRINT_HARDCOVER_BOOK: 149_900,
          PRINT_FAN_POSTER: 69_900,
          GIFT_HOUSEHOLD_VAULT: 199_900,
        };
        const authHeader = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
        const rzResp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: { Authorization: `Basic ${authHeader}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: amountMap[body.tier],
            currency: 'INR',
            receipt: `vault_${ctx.vaultId.slice(0, 12)}`,
            notes: {
              vault_id: ctx.vaultId,
              tier: body.tier,
              dedication_note: body.dedication_note ?? '',
              recipient_contact: body.recipient_contact ?? '',
            },
          }),
        });
        const order = await rzResp.json();
        return reply.send({ provider: 'RAZORPAY', key_id: config.razorpayKeyId, order });
      }

      if (!config.stripeSecretKey) {
        return reply.code(503).send({
          error: 'STRIPE_NOT_CONFIGURED',
          message: 'Set STRIPE_SECRET_KEY in .env to launch live international card checkout.',
        });
      }
      const isOneTime = body.tier !== 'HOUSEHOLD_VAULT' && body.tier !== 'INDIVIDUAL' && body.tier !== 'ADDON_PRO_TOOLS';
      const centsMap: Record<typeof body.tier, number> = {
        HOUSEHOLD_VAULT: 8900,
        INDIVIDUAL: 5900,
        ADDON_VOICE_120: 999,
        ADDON_STORAGE_250: 1499,
        ADDON_PRO_TOOLS: 1499,
        ADDON_PHOTO_RESTORE: 499,
        PRINT_HARDCOVER_BOOK: 4900,
        PRINT_FAN_POSTER: 2900,
        GIFT_HOUSEHOLD_VAULT: 8900,
      };
      const params = new URLSearchParams({
        mode: isOneTime ? 'payment' : 'subscription',
        success_url: `${config.appBaseUrl}/vault/${ctx.vaultId}?billing=success`,
        cancel_url: `${config.appBaseUrl}/vault/${ctx.vaultId}?billing=cancelled`,
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][product_data][name]': `ProudLineage ${body.tier}`,
        'line_items[0][price_data][unit_amount]': String(centsMap[body.tier]),
        'line_items[0][quantity]': '1',
        'metadata[vault_id]': ctx.vaultId,
        'metadata[tier]': body.tier,
        'metadata[dedication_note]': body.dedication_note ?? '',
        'metadata[recipient_contact]': body.recipient_contact ?? '',
      });
      if (!isOneTime) {
        params.set('line_items[0][price_data][recurring][interval]', 'year');
      }
      const stResp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.stripeSecretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });
      const session = await stResp.json();
      return reply.send({ provider: 'STRIPE', session });
    },
  );

  app.post('/v1/billing/webhooks/razorpay', async (request, reply) => {
    const signature = request.headers['x-razorpay-signature'] as string | undefined;
    if (!config.razorpayWebhookSecret || !signature) {
      return reply.code(400).send({ error: 'MISSING_WEBHOOK_SIGNATURE' });
    }
    const rawBody = (request as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(request.body);
    const expected = crypto.createHmac('sha256', config.razorpayWebhookSecret).update(rawBody).digest('hex');
    if (!timingSafeHexEqual(signature, expected)) return reply.code(401).send({ error: 'INVALID_SIGNATURE' });

    const payload = request.body as {
      id?: string;
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            notes?: { vault_id?: string; tier?: string; dedication_note?: string; recipient_contact?: string };
          };
        };
      };
    };
    const eventEntity = payload.payload?.payment?.entity;
    const notes = eventEntity?.notes;
    const vaultId = notes?.vault_id;
    const tier = notes?.tier ?? 'HOUSEHOLD_VAULT';
    const headerEventId = request.headers['x-razorpay-event-id'];
    const rawEventId =
      (typeof headerEventId === 'string' && headerEventId) ||
      payload.id ||
      (eventEntity?.id ? `${eventEntity.id}:${payload.event ?? 'payment'}` : undefined);
    if (vaultId) {
      await fulfillBillingOrder(pool, vaultId, tier, 'IN', notes, rawEventId ? `razorpay:${rawEventId}` : undefined);
    }
    return reply.send({ ok: true });
  });

  app.post('/v1/billing/webhooks/stripe', async (request, reply) => {
    const signature = request.headers['stripe-signature'] as string | undefined;
    if (!config.stripeWebhookSecret || !signature) {
      return reply.code(400).send({ error: 'MISSING_STRIPE_SIGNATURE' });
    }
    const rawBody = (request as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(request.body);
    if (!verifyStripeWebhookSignature(rawBody, signature, config.stripeWebhookSecret)) {
      return reply.code(401).send({ error: 'INVALID_STRIPE_SIGNATURE' });
    }
    const event = request.body as {
      id?: string;
      type?: string;
      data?: { object?: { metadata?: { vault_id?: string; tier?: string; dedication_note?: string; recipient_contact?: string } } };
    };
    const meta = event.data?.object?.metadata;
    const vaultId = meta?.vault_id;
    const tier = meta?.tier ?? 'HOUSEHOLD_VAULT';
    const webhookEventId = event.id ? `stripe:${event.id}` : undefined;
    if (vaultId && event.type === 'checkout.session.completed') {
      await fulfillBillingOrder(pool, vaultId, tier, 'GL', meta, webhookEventId);
    } else if (vaultId && event.type === 'customer.subscription.deleted') {
      await withSystemTransaction(pool, async (client) => {
        await client.query(
          `UPDATE vaults SET subscription_status = 'CANCELLED_READ_ONLY' WHERE id = $1`,
          [vaultId],
        );
      });
    }
    return reply.send({ received: true });
  });

  // Explicit Vault Cancellation -> Permanent Read-Only Mode (Zero Lock-Out / Full .gdz Export)
  app.post(
    '/v1/vaults/:vaultId/billing/cancel',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      await withSystemTransaction(pool, async (client) => {
        await client.query(`UPDATE vaults SET subscription_status = 'CANCELLED_READ_ONLY' WHERE id = $1`, [ctx.vaultId]);
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'VAULT_CANCELLED_READ_ONLY',
          resourceType: 'VAULT',
          resourceId: ctx.vaultId,
          ipAddress: request.ip,
        });
      });
      return {
        subscription_status: 'CANCELLED_READ_ONLY',
        export_retained: true,
        message: 'Vault transitioned cleanly to permanent read-only mode with unrestricted GEDCOM 7.0 export.',
      };
    },
  );

  // 7 Mandatory Behavioral Telemetry Metrics Dashboard
  app.get(
    '/v1/vaults/:vaultId/telemetry',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      return withSystemTransaction(pool, async (client) => {
        const inv = await client.query<{
          sent_k0: string;
          claimed_k0: string;
          sent_k1: string;
          claimed_k1: string;
        }>(
          `SELECT
             COUNT(*) FILTER (WHERE hop_depth = 0)::text AS sent_k0,
             COUNT(*) FILTER (WHERE hop_depth = 0 AND claimed_at IS NOT NULL)::text AS claimed_k0,
             COUNT(*) FILTER (WHERE hop_depth > 0)::text AS sent_k1,
             COUNT(*) FILTER (WHERE hop_depth > 0 AND claimed_at IS NOT NULL)::text AS claimed_k1
           FROM invites WHERE vault_id = $1`,
          [ctx.vaultId],
        );
        const contributors = await client.query<{ count: string }>(
          `SELECT COUNT(DISTINCT created_by)::text AS count FROM assertions WHERE vault_id = $1`,
          [ctx.vaultId],
        );
        const weeklyContrib = await client.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM assertions WHERE vault_id = $1 AND created_at >= NOW() - INTERVAL '7 days'`,
          [ctx.vaultId],
        );
        const nodes = await client.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM persons WHERE vault_id = $1 AND merged_into_person_id IS NULL`,
          [ctx.vaultId],
        );
        const memories = await client.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM voice_memories WHERE vault_id = $1 AND revoked_at IS NULL`,
          [ctx.vaultId],
        );

        const s0 = Number(inv.rows[0]?.sent_k0 ?? 0);
        const c0 = Number(inv.rows[0]?.claimed_k0 ?? 0);
        const s1 = Number(inv.rows[0]?.sent_k1 ?? 0);
        const c1 = Number(inv.rows[0]?.claimed_k1 ?? 0);
        const nodeCount = Number(nodes.rows[0]?.count ?? 0);
        return {
          invite_claim_rate_k0: s0 > 0 ? Number((c0 / s0).toFixed(3)) : 0,
          invite_claim_rate_k1: s1 > 0 ? Number((c1 / s1).toFixed(3)) : 0,
          contributors_per_household: Number(contributors.rows[0]?.count ?? 0),
          three_gen_depth_reached: nodeCount >= 15,
          weekly_family_contributions: Number(weeklyContrib.rows[0]?.count ?? 0),
          voice_memories_per_household: Number(memories.rows[0]?.count ?? 0),
          person_node_count: nodeCount,
        };
      });
    },
  );
}

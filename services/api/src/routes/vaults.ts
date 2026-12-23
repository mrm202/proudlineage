import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { z } from 'zod';
import {
  CreatePersonRequestSchema,
  CreateRelationshipRequestSchema,
  KinshipResolveRequestSchema,
  UpdatePersonRequestSchema,
  UpdateRelationshipRequestSchema,
  UpdateVaultMemberSchema,
  UpdateVaultSettingsSchema,
  type TerminologyPackId,
  type DisplayQualifierMode,
} from '@proudlineage/contracts';
import { resolveAllFromAnchor, resolveKinship } from '@proudlineage/kinship-engine';
import type { AppConfig } from '../config.js';
import { withSystemTransaction, withVaultTransaction } from '../db.js';
import {
  checkOrSaveIdempotency,
  requireAuth,
  requireVaultRole,
  requireWritableVault,
  storeIdempotencyResult,
} from '../middleware.js';
import { generateWrappedDek, recordComplianceAuditLog } from '../security.js';

const CreateVaultSchema = z.object({
  name: z.string().min(2).max(160),
  terminology_pack: z.enum(['hi-IN-north', 'hi-IN-bihari', 'en-IN', 'mr-IN', 'gu-IN', 'ta-IN', 'pa-IN']).default('hi-IN-north'),
  billing_market: z.enum(['IN', 'GL']).default('IN'),
});

const RelativeAgeSchema = z.object({
  older_person_id: z.string().uuid(),
  younger_person_id: z.string().uuid(),
});

const ReviewAssertionSchema = z.object({
  decision: z.enum(['ACCEPTED', 'DISPUTED', 'REJECTED', 'REVOKED']),
  comment: z.string().max(500).optional(),
});

const AddPersonNameSchema = z.object({
  name_type: z.enum(['BIRTH', 'MARRIED', 'MAIDEN', 'NICKNAME', 'HONORIFIC', 'CLAN_OR_GOTRA']).default('BIRTH'),
  lang_script: z.string().min(2).max(20).default('en'),
  full_name: z.string().min(1).max(200),
  given_name: z.string().max(120).optional(),
  surname: z.string().max(120).optional(),
  is_primary: z.boolean().default(false),
});

export function registerVaultRoutes(app: FastifyInstance, pool: pg.Pool, config: AppConfig) {
  const auth = requireAuth(config);

  app.get('/v1/vaults', { preHandler: [auth] }, async (request) => {
    const userId = request.authUser!.sub;
    const vaults = await withSystemTransaction(pool, async (client) => {
      const res = await client.query(
        `SELECT v.id, v.name, v.graph_version, v.terminology_pack, v.dialect_overrides,
                v.display_qualifier_mode, v.subscription_tier, v.subscription_status,
                v.billing_market, vm.role, vm.branch_scope, vm.person_id AS self_person_id
         FROM vaults v
         JOIN vault_members vm ON vm.vault_id = v.id
         WHERE vm.user_id = $1
         ORDER BY v.created_at DESC`,
        [userId],
      );
      return res.rows;
    });
    return { vaults };
  });

  app.post('/v1/vaults', { preHandler: [auth] }, async (request, reply) => {
    const idem = await checkOrSaveIdempotency(pool, request, request.authUser!.sub);
    if (idem.hit) return reply.code(idem.statusCode).send(idem.body);

    const body = CreateVaultSchema.parse(request.body);
    const userId = request.authUser!.sub;
    const wrappedDek = generateWrappedDek(config.kmsMasterKeyHex);

    const vault = await withSystemTransaction(pool, async (client) => {
      const vRes = await client.query(
        `INSERT INTO vaults (name, terminology_pack, billing_market, encrypted_dek, created_by)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, name, graph_version, terminology_pack, subscription_tier, subscription_status`,
        [body.name, body.terminology_pack, body.billing_market, wrappedDek, userId],
      );
      const created = vRes.rows[0];
      await client.query(
        `INSERT INTO vault_members (vault_id, user_id, role, branch_scope, two_fa_enabled)
         VALUES ($1, $2, 'STEWARD', 'ALL', TRUE)`,
        [created.id, userId],
      );
      await recordComplianceAuditLog(client, {
        vaultId: created.id,
        actorUserId: userId,
        action: 'VAULT_CREATED',
        resourceType: 'VAULT',
        resourceId: created.id,
        ipAddress: request.ip,
      });
      await storeIdempotencyResult(client, idem.key, request, userId, 201, { vault: created });
      return created;
    });

    return reply.code(201).send({ vault });
  });

  app.get(
    '/v1/vaults/:vaultId/graph',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { anchorPersonId } = request.query as { anchorPersonId?: string };

      const data = await withVaultTransaction(pool, ctx, async (client) => {
        const vaultRes = await client.query(
          `SELECT id, name, graph_version, terminology_pack, dialect_overrides, display_qualifier_mode,
                  subscription_tier, subscription_status, billing_market
           FROM vaults WHERE id = $1`,
          [ctx.vaultId],
        );
        const vault = vaultRes.rows[0];

        const personsRes = await client.query(
          `SELECT id, vault_id, version_id, gender, living_status, privacy_class,
                  birth_date::text, birth_date_qualifier, birth_date_phrase,
                  death_date::text, birth_order_ordinal, hometown, is_minor, tombstoned_at
           FROM persons
           WHERE merged_into_person_id IS NULL
           ORDER BY created_at ASC`,
        );

        const namesRes = await client.query(
          `SELECT id, person_id, name_type, lang_script, full_name, given_name, surname, is_primary
           FROM person_names ORDER BY is_primary DESC, created_at ASC`,
        );

        const relRes = await client.query(
          `SELECT id, vault_id, version_id, graph_domain, rel_type, from_person_id, to_person_id,
                  historical_status, effective_from::text, effective_to::text, source_assertion_id
           FROM relationships ORDER BY created_at ASC`,
        );

        const relAgeRes = await client.query(
          `SELECT id, older_person_id, younger_person_id, status
           FROM relative_age_assertions WHERE status = 'ACCEPTED'`,
        );

        const namesByPerson = new Map<string, typeof namesRes.rows>();
        for (const n of namesRes.rows) {
          const list = namesByPerson.get(n.person_id) ?? [];
          list.push(n);
          namesByPerson.set(n.person_id, list);
        }

        const persons = personsRes.rows.map((p) => {
          const pNames = namesByPerson.get(p.id) ?? [];
          const primaryName = pNames.find((n) => n.is_primary)?.full_name ?? pNames[0]?.full_name ?? 'Relative';
          return { ...p, display_name: primaryName, names: pNames };
        });

        const anchor = anchorPersonId ?? persons[0]?.id;
        const kinshipBadges = anchor
          ? resolveAllFromAnchor(
              { persons, relationships: relRes.rows, relativeAges: relAgeRes.rows },
              anchor,
              {
                terminologyPack: vault.terminology_pack as TerminologyPackId,
                dialectOverrides: vault.dialect_overrides ?? {},
                displayQualifierMode: vault.display_qualifier_mode as DisplayQualifierMode,
              },
            )
          : {};

        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'VAULT_GRAPH_READ',
          resourceType: 'VAULT',
          resourceId: ctx.vaultId,
          ipAddress: request.ip,
        });

        return {
          vault,
          persons,
          relationships: relRes.rows,
          relativeAges: relAgeRes.rows,
          anchorPersonId: anchor ?? null,
          kinshipBadges,
        };
      });

      reply.header('ETag', `"v${data.vault.graph_version}"`);
      return reply.send(data);
    },
  );

  app.post(
    '/v1/vaults/:vaultId/persons',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const idem = await checkOrSaveIdempotency(pool, request, ctx.userId);
      if (idem.hit) return reply.code(idem.statusCode).send(idem.body);

      const body = CreatePersonRequestSchema.parse(request.body);

      const outcome = await withVaultTransaction(pool, ctx, async (client) => {
        const quotaCheck = await client.query<{ subscription_tier: string; active_count: string }>(
          `SELECT v.subscription_tier,
                  (SELECT COUNT(*)::text FROM persons p WHERE p.vault_id = v.id AND p.merged_into_person_id IS NULL) AS active_count
           FROM vaults v WHERE v.id = $1`,
          [ctx.vaultId],
        );
        const tier = quotaCheck.rows[0]?.subscription_tier ?? 'FREE';
        const activeCount = Number(quotaCheck.rows[0]?.active_count ?? 0);
        if (tier === 'FREE' && activeCount >= 75) {
          return { quotaExceeded: true as const, limit: 75, current: activeCount };
        }

        const pRes = await client.query(
          `INSERT INTO persons (
             vault_id, gender, living_status, privacy_class, birth_date, birth_date_qualifier,
             birth_date_phrase, death_date, birth_order_ordinal, hometown, is_minor, guardian_user_id, created_by
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           RETURNING *`,
          [
            ctx.vaultId,
            body.gender,
            body.living_status,
            body.privacy_class,
            body.birth_date ?? null,
            body.birth_date_qualifier ?? 'EXACT',
            body.birth_date_phrase ?? null,
            body.death_date ?? null,
            body.birth_order_ordinal ?? null,
            body.hometown ?? null,
            body.is_minor,
            body.is_minor ? ctx.userId : null,
            ctx.userId,
          ],
        );
        const person = pRes.rows[0];

        for (const nm of body.names) {
          await client.query(
            `INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, given_name, surname, is_primary)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              ctx.vaultId,
              person.id,
              nm.name_type,
              nm.lang_script,
              nm.full_name,
              nm.given_name ?? null,
              nm.surname ?? null,
              nm.is_primary,
            ],
          );
        }

        await client.query(
          `INSERT INTO assertions (vault_id, entity_type, entity_id, field_name, proposed_value, status, source_type, created_by)
           VALUES ($1, 'PERSON', $2, 'create', $3::jsonb, 'ACCEPTED', 'MANUAL', $4)`,
          [ctx.vaultId, person.id, JSON.stringify(body), ctx.userId],
        );

        await client.query(`UPDATE vaults SET graph_version = graph_version + 1, updated_at = NOW() WHERE id = $1`, [
          ctx.vaultId,
        ]);

        await client.query(
          `INSERT INTO domain_outbox (vault_id, idempotency_key, job_type, payload)
           VALUES ($1, $2, 'GRAPH_UPDATED', $3::jsonb)
           ON CONFLICT (idempotency_key) DO NOTHING`,
          [ctx.vaultId, `GRAPH_UPDATED:${person.id}:${Date.now()}`, JSON.stringify({ personId: person.id })],
        );

        await storeIdempotencyResult(client, idem.key, request, ctx.userId, 201, { person });
        return { quotaExceeded: false as const, person };
      });

      if (outcome.quotaExceeded) {
        return reply.code(402).send({
          error: 'QUOTA_EXCEEDED',
          quota_type: 'PERSONS',
          limit: outcome.limit,
          current: outcome.current,
          upgrade_tier: 'HOUSEHOLD_VAULT',
          message: 'Free Core supports up to 75 relatives. Upgrade to Household Vault for unlimited family members.',
        });
      }

      reply.header('ETag', `"v${outcome.person.version_id}"`);
      return reply.code(201).send({ person: outcome.person });
    },
  );

  // Optimistic Concurrency Control (OCC) over Append-Only Assertions:
  // Concurrent edits to the same person with stale expected_version_id NEVER silently overwrite;
  // they automatically save as a DISPUTED assertion routed to the Steward review queue!
  app.patch(
    '/v1/vaults/:vaultId/persons/:personId',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { personId } = request.params as { personId: string };
      const body = UpdatePersonRequestSchema.parse(request.body);

      const outcome = await withVaultTransaction(pool, ctx, async (client) => {
        const locked = await client.query<{ id: string; version_id: number }>(
          `SELECT id, version_id FROM persons WHERE id = $1 AND vault_id = $2 FOR UPDATE`,
          [personId, ctx.vaultId],
        );
        if (locked.rowCount === 0) {
          return { kind: 'NOT_FOUND' as const };
        }

        const currentVersion = Number(locked.rows[0].version_id);
        if (currentVersion !== body.expected_version_id) {
          // Zero Last-Write-Wins loss: store conflicting edit as DISPUTED assertion
          const disp = await client.query(
            `INSERT INTO assertions (
               vault_id, entity_type, entity_id, field_name, proposed_value,
               status, source_type, expected_version_id, created_by
             )
             VALUES ($1, 'PERSON', $2, 'concurrent_update', $3::jsonb, 'DISPUTED', 'CONFLICT_OCC', $4, $5)
             RETURNING *`,
            [ctx.vaultId, personId, JSON.stringify(body), body.expected_version_id, ctx.userId],
          );
          return {
            kind: 'CONFLICT_DISPUTED' as const,
            currentVersion,
            disputedAssertion: disp.rows[0],
          };
        }

        const updated = await client.query(
          `UPDATE persons
           SET gender = COALESCE($3, gender),
               living_status = COALESCE($4, living_status),
               privacy_class = COALESCE($5, privacy_class),
               birth_date = COALESCE($6, birth_date),
               birth_date_qualifier = COALESCE($7, birth_date_qualifier),
               birth_date_phrase = COALESCE($8, birth_date_phrase),
               death_date = COALESCE($9, death_date),
               birth_order_ordinal = COALESCE($10, birth_order_ordinal),
               hometown = COALESCE($11, hometown),
               version_id = version_id + 1,
               updated_at = NOW()
           WHERE id = $1 AND vault_id = $2
           RETURNING *`,
          [
            personId,
            ctx.vaultId,
            body.gender ?? null,
            body.living_status ?? null,
            body.privacy_class ?? null,
            body.birth_date ?? null,
            body.birth_date_qualifier ?? null,
            body.birth_date_phrase ?? null,
            body.death_date ?? null,
            body.birth_order_ordinal ?? null,
            body.hometown ?? null,
          ],
        );

        if (body.names && body.names.length > 0) {
          await client.query(`DELETE FROM person_names WHERE person_id = $1 AND vault_id = $2`, [personId, ctx.vaultId]);
          for (const nm of body.names) {
            await client.query(
              `INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, given_name, surname, is_primary)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                ctx.vaultId,
                personId,
                nm.name_type,
                nm.lang_script,
                nm.full_name,
                nm.given_name ?? null,
                nm.surname ?? null,
                nm.is_primary,
              ],
            );
          }
        }

        await client.query(
          `INSERT INTO assertions (vault_id, entity_type, entity_id, field_name, proposed_value, status, source_type, expected_version_id, created_by)
           VALUES ($1, 'PERSON', $2, 'update', $3::jsonb, 'ACCEPTED', 'MANUAL', $4, $5)`,
          [ctx.vaultId, personId, JSON.stringify(body), body.expected_version_id, ctx.userId],
        );
        await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [ctx.vaultId]);

        return { kind: 'ACCEPTED' as const, person: updated.rows[0] };
      });

      if (outcome.kind === 'NOT_FOUND') {
        return reply.code(404).send({ error: 'NOT_FOUND', message: 'Person not found in vault' });
      }
      if (outcome.kind === 'CONFLICT_DISPUTED') {
        return reply.code(409).send({
          error: 'OCC_CONFLICT_SAVED_AS_DISPUTED',
          message:
            'Another family member edited this person concurrently. Your edit was preserved non-destructively as a DISPUTED assertion for Steward review.',
          current_version_id: outcome.currentVersion,
          assertion: outcome.disputedAssertion,
        });
      }

      reply.header('ETag', `"v${outcome.person.version_id}"`);
      return reply.send({ person: outcome.person });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/relationships',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = CreateRelationshipRequestSchema.parse(request.body);

      // Canonical UUID_A < UUID_B normalization for undirected PARTNERSHIP edges
      let fromId = body.from_person_id;
      let toId = body.to_person_id;
      if (body.graph_domain === 'PARTNERSHIP' && fromId > toId) {
        [fromId, toId] = [toId, fromId];
      }

      try {
        const edge = await withVaultTransaction(pool, ctx, async (client) => {
          // Row-level lock on biological parent writes per operational spec #3
          if (body.graph_domain === 'BIO_PARENTAGE') {
            await client.query(`SELECT id FROM persons WHERE id IN ($1, $2) AND vault_id = $3 FOR UPDATE`, [
              fromId,
              toId,
              ctx.vaultId,
            ]);
          }

          const aRes = await client.query<{ id: string }>(
            `INSERT INTO assertions (vault_id, entity_type, field_name, proposed_value, status, source_type, created_by)
             VALUES ($1, 'RELATIONSHIP', $2, $3::jsonb, 'ACCEPTED', 'MANUAL', $4)
             RETURNING id`,
            [ctx.vaultId, body.rel_type, JSON.stringify({ ...body, from_person_id: fromId, to_person_id: toId }), ctx.userId],
          );

          const rRes = await client.query(
            `INSERT INTO relationships (
               vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status,
               effective_from, effective_from_qualifier, effective_from_phrase, effective_to, source_assertion_id, created_by
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             RETURNING *`,
            [
              ctx.vaultId,
              body.graph_domain,
              body.rel_type,
              fromId,
              toId,
              body.historical_status,
              body.effective_from ?? null,
              body.effective_from_qualifier ?? 'EXACT',
              body.effective_from_phrase ?? null,
              body.effective_to ?? null,
              aRes.rows[0].id,
              ctx.userId,
            ],
          );

          await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [ctx.vaultId]);
          return rRes.rows[0];
        });

        return reply.code(201).send({ relationship: edge });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Relationship constraint error';
        if (msg.includes('BIO_PARENTAGE') || msg.includes('LEGAL_SOCIAL')) {
          return reply.code(422).send({ error: 'GRAPH_INVARIANT_VIOLATION', message: msg });
        }
        throw err;
      }
    },
  );

  app.post(
    '/v1/vaults/:vaultId/relative-age',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = RelativeAgeSchema.parse(request.body);
      const record = await withVaultTransaction(pool, ctx, async (client) => {
        const res = await client.query(
          `INSERT INTO relative_age_assertions (vault_id, older_person_id, younger_person_id, created_by)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (vault_id, older_person_id, younger_person_id) DO UPDATE SET status = 'ACCEPTED'
           RETURNING *`,
          [ctx.vaultId, body.older_person_id, body.younger_person_id, ctx.userId],
        );
        await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [ctx.vaultId]);
        return res.rows[0];
      });
      return reply.code(201).send({ relative_age: record });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/kinship/resolve',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      const body = KinshipResolveRequestSchema.parse(request.body);

      return withVaultTransaction(pool, ctx, async (client) => {
        const vRes = await client.query(
          `SELECT graph_version, dialect_overrides FROM vaults WHERE id = $1`,
          [ctx.vaultId],
        );
        const vault = vRes.rows[0];
        const persons = (await client.query(`SELECT id, gender, birth_date::text, birth_order_ordinal FROM persons`)).rows;
        const relationships = (
          await client.query(`SELECT id, graph_domain, rel_type, from_person_id, to_person_id, historical_status FROM relationships`)
        ).rows;
        const relativeAges = (
          await client.query(`SELECT older_person_id, younger_person_id FROM relative_age_assertions WHERE status = 'ACCEPTED'`)
        ).rows;

        const resolution = resolveKinship(
          { persons, relationships, relativeAges },
          body.anchor_person_id,
          body.target_person_id,
          {
            terminologyPack: body.terminology_pack,
            dialectOverrides: vault?.dialect_overrides ?? {},
            displayQualifierMode: body.display_qualifier_mode,
          },
        );

        await client.query(
          `INSERT INTO derived_kinship_cache (vault_id, graph_version, anchor_person_id, target_person_id, terminology_pack, resolution_payload)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb)
           ON CONFLICT (vault_id, graph_version, anchor_person_id, target_person_id, terminology_pack)
           DO UPDATE SET resolution_payload = EXCLUDED.resolution_payload`,
          [
            ctx.vaultId,
            vault.graph_version,
            body.anchor_person_id,
            body.target_person_id,
            body.terminology_pack,
            JSON.stringify(resolution),
          ],
        );

        return resolution;
      });
    },
  );

  app.get(
    '/v1/vaults/:vaultId/assertions',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      const assertions = await withVaultTransaction(pool, ctx, async (client) => {
        const res = await client.query(
          `SELECT a.*, u.display_name AS author_name
           FROM assertions a
           LEFT JOIN users u ON u.id = a.created_by
           ORDER BY CASE WHEN a.status IN ('DISPUTED', 'PROPOSED') THEN 0 ELSE 1 END, a.created_at DESC
           LIMIT 200`,
        );
        return res.rows;
      });
      return { assertions };
    },
  );

  // Non-destructive Person Merge (Splink 4 duplicate resolution)
  app.post(
    '/v1/vaults/:vaultId/persons/merge',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = z
        .object({
          source_person_id: z.string().uuid(),
          target_person_id: z.string().uuid(),
        })
        .refine((d) => d.source_person_id !== d.target_person_id, {
          message: 'source_person_id and target_person_id must differ',
        })
        .parse(request.body);

      const merged = await withVaultTransaction(pool, ctx, async (client) => {
        const [firstId, secondId] =
          body.source_person_id < body.target_person_id
            ? [body.source_person_id, body.target_person_id]
            : [body.target_person_id, body.source_person_id];

        const locked = await client.query(
          `SELECT id FROM persons WHERE vault_id = $1 AND id IN ($2, $3) AND merged_into_person_id IS NULL FOR UPDATE`,
          [ctx.vaultId, firstId, secondId],
        );
        if (locked.rowCount !== 2) return null;

        await client.query(`UPDATE person_names SET person_id = $2, is_primary = FALSE WHERE person_id = $1 AND vault_id = $3`, [
          body.source_person_id,
          body.target_person_id,
          ctx.vaultId,
        ]);
        await client.query(`UPDATE life_events SET person_id = $2 WHERE person_id = $1 AND vault_id = $3`, [
          body.source_person_id,
          body.target_person_id,
          ctx.vaultId,
        ]);
        await client.query(`UPDATE voice_memories SET person_id = $2 WHERE person_id = $1 AND vault_id = $3`, [
          body.source_person_id,
          body.target_person_id,
          ctx.vaultId,
        ]);
        await client.query(
          `UPDATE relationships SET from_person_id = $2
           WHERE from_person_id = $1 AND to_person_id <> $2 AND vault_id = $3`,
          [body.source_person_id, body.target_person_id, ctx.vaultId],
        );
        await client.query(
          `UPDATE relationships SET to_person_id = $2
           WHERE to_person_id = $1 AND from_person_id <> $2 AND vault_id = $3`,
          [body.source_person_id, body.target_person_id, ctx.vaultId],
        );
        await client.query(
          `UPDATE persons SET merged_into_person_id = $2, updated_at = NOW() WHERE id = $1 AND vault_id = $3`,
          [body.source_person_id, body.target_person_id, ctx.vaultId],
        );
        await client.query(
          `INSERT INTO assertions (vault_id, entity_type, entity_id, field_name, proposed_value, status, source_type, created_by)
           VALUES ($1, 'PERSON', $2, 'merge', $3::jsonb, 'ACCEPTED', 'MANUAL', $4)`,
          [ctx.vaultId, body.target_person_id, JSON.stringify(body), ctx.userId],
        );
        await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [ctx.vaultId]);
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'PERSON_MERGED_TOMBSTONE',
          resourceType: 'PERSON',
          resourceId: body.source_person_id,
          ipAddress: request.ip,
          metadata: { target_person_id: body.target_person_id },
        });
        return { merged_source_id: body.source_person_id, target_person_id: body.target_person_id };
      });

      if (!merged) return reply.code(404).send({ error: 'MERGE_CANDIDATES_NOT_FOUND' });
      return reply.send({ merged: true, ...merged });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/assertions/:assertionId/review',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { assertionId } = request.params as { assertionId: string };
      const body = ReviewAssertionSchema.parse(request.body);

      const reviewed = await withVaultTransaction(pool, ctx, async (client) => {
        const aRes = await client.query<{
          id: string;
          entity_type: string;
          entity_id: string | null;
          proposed_value: Record<string, unknown>;
        }>(
          `UPDATE assertions SET status = $3 WHERE id = $1 AND vault_id = $2 RETURNING *`,
          [assertionId, ctx.vaultId, body.decision],
        );
        if (aRes.rowCount === 0) return null;
        const assertion = aRes.rows[0];

        if (body.decision === 'ACCEPTED' && assertion.entity_type === 'PERSON' && assertion.entity_id) {
          const pv = assertion.proposed_value ?? {};
          await client.query(
            `UPDATE persons
             SET gender = COALESCE($3, gender),
                 living_status = COALESCE($4, living_status),
                 privacy_class = COALESCE($5, privacy_class),
                 birth_date = COALESCE($6, birth_date),
                 birth_date_qualifier = COALESCE($7, birth_date_qualifier),
                 birth_date_phrase = COALESCE($8, birth_date_phrase),
                 death_date = COALESCE($9, death_date),
                 birth_order_ordinal = COALESCE($10, birth_order_ordinal),
                 hometown = COALESCE($11, hometown),
                 version_id = version_id + 1,
                 updated_at = NOW()
             WHERE id = $1 AND vault_id = $2`,
            [
              assertion.entity_id,
              ctx.vaultId,
              typeof pv.gender === 'string' ? pv.gender : null,
              typeof pv.living_status === 'string' ? pv.living_status : null,
              typeof pv.privacy_class === 'string' ? pv.privacy_class : null,
              typeof pv.birth_date === 'string' ? pv.birth_date : null,
              typeof pv.birth_date_qualifier === 'string' ? pv.birth_date_qualifier : null,
              typeof pv.birth_date_phrase === 'string' ? pv.birth_date_phrase : null,
              typeof pv.death_date === 'string' ? pv.death_date : null,
              typeof pv.birth_order_ordinal === 'number' ? pv.birth_order_ordinal : null,
              typeof pv.hometown === 'string' ? pv.hometown : null,
            ],
          );
        }

        if (body.decision === 'ACCEPTED' && assertion.entity_type === 'RELATIONSHIP' && assertion.entity_id) {
          const pv = assertion.proposed_value ?? {};
          await client.query(
            `UPDATE relationships
             SET historical_status = COALESCE($3, historical_status),
                 effective_from = COALESCE($4, effective_from),
                 effective_from_qualifier = COALESCE($5, effective_from_qualifier),
                 effective_from_phrase = COALESCE($6, effective_from_phrase),
                 effective_to = COALESCE($7, effective_to),
                 version_id = version_id + 1
             WHERE id = $1 AND vault_id = $2`,
            [
              assertion.entity_id,
              ctx.vaultId,
              typeof pv.historical_status === 'string' ? pv.historical_status : null,
              typeof pv.effective_from === 'string' ? pv.effective_from : null,
              typeof pv.effective_from_qualifier === 'string' ? pv.effective_from_qualifier : null,
              typeof pv.effective_from_phrase === 'string' ? pv.effective_from_phrase : null,
              typeof pv.effective_to === 'string' ? pv.effective_to : null,
            ],
          );
        }

        await client.query(
          `INSERT INTO assertion_reviews (vault_id, assertion_id, reviewer_id, decision, comment)
           VALUES ($1, $2, $3, $4, $5)`,
          [ctx.vaultId, assertionId, ctx.userId, body.decision, body.comment ?? null],
        );
        await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [ctx.vaultId]);
        return assertion;
      });

      if (!reviewed) return reply.code(404).send({ error: 'NOT_FOUND' });
      return reply.send({ assertion: reviewed });
    },
  );

  app.patch(
    '/v1/vaults/:vaultId',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const body = UpdateVaultSettingsSchema.parse(request.body);
      const updated = await withVaultTransaction(pool, ctx, async (client) => {
        const res = await client.query(
          `UPDATE vaults
           SET name = COALESCE($2, name),
               terminology_pack = COALESCE($3, terminology_pack),
               dialect_overrides = COALESCE($4::jsonb, dialect_overrides),
               display_qualifier_mode = COALESCE($5, display_qualifier_mode),
               graph_version = graph_version + 1
           WHERE id = $1
           RETURNING id, name, terminology_pack, dialect_overrides, display_qualifier_mode, graph_version, subscription_tier, subscription_status`,
          [
            ctx.vaultId,
            body.name ?? null,
            body.terminology_pack ?? null,
            body.dialect_overrides ? JSON.stringify(body.dialect_overrides) : null,
            body.display_qualifier_mode ?? null,
          ],
        );
        if (res.rowCount === 0) return null;
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'VAULT_SETTINGS_UPDATED',
          resourceType: 'VAULT',
          resourceId: ctx.vaultId,
          ipAddress: request.ip,
          metadata: body as Record<string, unknown>,
        });
        return res.rows[0];
      });
      if (!updated) return reply.code(404).send({ error: 'VAULT_NOT_FOUND' });
      return reply.send({ vault: updated });
    },
  );

  app.get(
    '/v1/vaults/:vaultId/members',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      const members = await withVaultTransaction(pool, ctx, async (client) => {
        const res = await client.query(
          `SELECT vm.id, vm.user_id, vm.role, vm.branch_scope, vm.branch_root_person_id,
                  vm.person_id, vm.joined_at, u.display_name, u.phone_e164, u.email
           FROM vault_members vm
           JOIN users u ON u.id = vm.user_id
           WHERE vm.vault_id = $1
           ORDER BY vm.joined_at ASC`,
          [ctx.vaultId],
        );
        return res.rows;
      });
      return { members };
    },
  );

  app.patch(
    '/v1/vaults/:vaultId/members/:memberId',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { memberId } = request.params as { memberId: string };
      const body = UpdateVaultMemberSchema.parse(request.body);
      const member = await withVaultTransaction(pool, ctx, async (client) => {
        if (body.role === 'EDITOR' || body.branch_scope === 'BRANCH_ONLY') {
          const check = await client.query<{ subscription_tier: string; editor_count: string }>(
            `SELECT v.subscription_tier,
                    (SELECT COUNT(*)::text FROM vault_members vm
                     WHERE vm.vault_id = v.id AND vm.role IN ('STEWARD', 'EDITOR') AND vm.id <> $2) AS editor_count
             FROM vaults v WHERE v.id = $1`,
            [ctx.vaultId, memberId],
          );
          const tier = check.rows[0]?.subscription_tier ?? 'FREE';
          const otherEditors = Number(check.rows[0]?.editor_count ?? 0);
          if (tier === 'FREE' && (body.branch_scope === 'BRANCH_ONLY' || otherEditors >= 1)) {
            return { quotaExceeded: true as const };
          }
        }

        const res = await client.query(
          `UPDATE vault_members
           SET role = COALESCE($3, role),
               branch_scope = COALESCE($4, branch_scope),
               branch_root_person_id = CASE
                 WHEN $4 = 'ALL' THEN NULL
                 ELSE COALESCE($5, branch_root_person_id)
               END
           WHERE id = $1 AND vault_id = $2
           RETURNING id, user_id, role, branch_scope, branch_root_person_id, person_id, joined_at`,
          [memberId, ctx.vaultId, body.role ?? null, body.branch_scope ?? null, body.branch_root_person_id ?? null],
        );
        if (res.rowCount === 0) return { member: null };
        await recordComplianceAuditLog(client, {
          vaultId: ctx.vaultId,
          actorUserId: ctx.userId,
          action: 'MEMBER_ACL_UPDATED',
          resourceType: 'VAULT_MEMBER',
          resourceId: memberId,
          ipAddress: request.ip,
          metadata: body as Record<string, unknown>,
        });
        return { member: res.rows[0] };
      });
      if ('quotaExceeded' in member) {
        return reply.code(402).send({
          error: 'QUOTA_EXCEEDED',
          quota_type: 'EDITORS_AND_BRANCH_ACL',
          upgrade_tier: 'HOUSEHOLD_VAULT',
          message: 'Multi-editor seats and branch-scoped privacy require Household Vault.',
        });
      }
      if (!member.member) return reply.code(404).send({ error: 'MEMBER_NOT_FOUND' });
      return reply.send({ member: member.member });
    },
  );

  app.patch(
    '/v1/vaults/:vaultId/relationships/:relationshipId',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { relationshipId } = request.params as { relationshipId: string };
      const body = UpdateRelationshipRequestSchema.parse(request.body);

      const outcome = await withVaultTransaction(pool, ctx, async (client) => {
        const currentRes = await client.query<{ version_id: number }>(
          `SELECT version_id FROM relationships WHERE id = $1 AND vault_id = $2 FOR UPDATE`,
          [relationshipId, ctx.vaultId],
        );
        if (currentRes.rowCount === 0) return { notFound: true as const };

        const currentVersion = currentRes.rows[0].version_id;
        if (currentVersion !== body.expected_version_id) {
          const disputed = await client.query(
            `INSERT INTO assertions
               (vault_id, entity_type, entity_id, field_name, proposed_value, status, source_type, confidence_score, expected_version_id, created_by)
             VALUES ($1, 'RELATIONSHIP', $2, 'temporal_or_status', $3::jsonb, 'DISPUTED', 'CONFLICT_OCC', 0.700, $4, $5)
             RETURNING *`,
            [ctx.vaultId, relationshipId, JSON.stringify(body), body.expected_version_id, ctx.userId],
          );
          return { conflict: true as const, currentVersion, assertion: disputed.rows[0] };
        }

        const updatedRes = await client.query(
          `UPDATE relationships
           SET historical_status = COALESCE($3, historical_status),
               effective_from = COALESCE($4, effective_from),
               effective_from_qualifier = COALESCE($5, effective_from_qualifier),
               effective_from_phrase = COALESCE($6, effective_from_phrase),
               effective_to = COALESCE($7, effective_to),
               version_id = version_id + 1
           WHERE id = $1 AND vault_id = $2
           RETURNING *`,
          [
            relationshipId,
            ctx.vaultId,
            body.historical_status ?? null,
            body.effective_from ?? null,
            body.effective_from_qualifier ?? null,
            body.effective_from_phrase ?? null,
            body.effective_to ?? null,
          ],
        );
        const accepted = await client.query(
          `INSERT INTO assertions
             (vault_id, entity_type, entity_id, field_name, proposed_value, status, source_type, confidence_score, expected_version_id, created_by)
           VALUES ($1, 'RELATIONSHIP', $2, 'temporal_or_status', $3::jsonb, 'ACCEPTED', 'MANUAL', 1.000, $4, $5)
           RETURNING *`,
          [ctx.vaultId, relationshipId, JSON.stringify(body), body.expected_version_id, ctx.userId],
        );
        await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [ctx.vaultId]);
        return {
          conflict: false as const,
          relationship: updatedRes.rows[0],
          assertion: accepted.rows[0],
        };
      });

      if ('notFound' in outcome) return reply.code(404).send({ error: 'RELATIONSHIP_NOT_FOUND' });
      if (outcome.conflict) {
        return reply.code(409).send({
          error: 'VERSION_CONFLICT',
          current_version_id: outcome.currentVersion,
          assertion: outcome.assertion,
        });
      }
      return reply.send({ relationship: outcome.relationship, assertion: outcome.assertion });
    },
  );

  app.post(
    '/v1/vaults/:vaultId/persons/:personId/names',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR']), requireWritableVault(pool)] },
    async (request, reply) => {
      const ctx = request.rlsContext!;
      const { personId } = request.params as { personId: string };
      const body = AddPersonNameSchema.parse(request.body);

      const inserted = await withVaultTransaction(pool, ctx, async (client) => {
        const exists = await client.query(`SELECT id FROM persons WHERE id = $1 AND vault_id = $2`, [personId, ctx.vaultId]);
        if (exists.rowCount === 0) return null;
        if (body.is_primary) {
          await client.query(`UPDATE person_names SET is_primary = FALSE WHERE person_id = $1 AND vault_id = $2`, [
            personId,
            ctx.vaultId,
          ]);
        }
        const res = await client.query(
          `INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, given_name, surname, is_primary)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
          [
            ctx.vaultId,
            personId,
            body.name_type,
            body.lang_script,
            body.full_name,
            body.given_name ?? null,
            body.surname ?? null,
            body.is_primary,
          ],
        );
        await client.query(`UPDATE persons SET version_id = version_id + 1, updated_at = NOW() WHERE id = $1 AND vault_id = $2`, [
          personId,
          ctx.vaultId,
        ]);
        await client.query(`UPDATE vaults SET graph_version = graph_version + 1 WHERE id = $1`, [ctx.vaultId]);
        return res.rows[0];
      });

      if (!inserted) return reply.code(404).send({ error: 'PERSON_NOT_FOUND' });
      return reply.code(201).send({ name: inserted });
    },
  );

  app.get(
    '/v1/vaults/:vaultId/search',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      const { q } = request.query as { q?: string };
      const query = (q ?? '').trim();
      if (!query) return { results: [], variants: [] };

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
        // Fallback cleanly to SQL multi-pattern search when AI worker is offline
      }

      const patterns = variants.slice(0, 8).map((v) => `%${v}%`);
      const results = await withVaultTransaction(pool, ctx, async (client) => {
        const res = await client.query(
          `SELECT DISTINCT p.id, p.gender, p.living_status, p.hometown,
                  COALESCE(
                    (SELECT pn2.full_name FROM person_names pn2
                     WHERE pn2.person_id = p.id AND pn2.vault_id = p.vault_id
                     ORDER BY pn2.is_primary DESC, pn2.created_at ASC LIMIT 1),
                    pn.full_name
                  ) AS display_name,
                  pn.full_name AS matched_name,
                  pn.lang_script,
                  pn.name_type
           FROM persons p
           JOIN person_names pn ON pn.person_id = p.id AND pn.vault_id = p.vault_id
           WHERE p.vault_id = $1
             AND pn.full_name ILIKE ANY($2::text[])
           ORDER BY display_name ASC
           LIMIT 30`,
          [ctx.vaultId, patterns],
        );
        return res.rows;
      });

      return { results, variants };
    },
  );

  app.get(
    '/v1/vaults/:vaultId/insights',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      return withVaultTransaction(pool, ctx, async (client) => {
        const peopleRes = await client.query<{
          id: string;
          living_status: string;
          birth_date: string | null;
          death_date: string | null;
          hometown: string | null;
          full_name: string | null;
        }>(
          `SELECT p.id, p.living_status, p.birth_date::text, p.death_date::text, p.hometown,
                  (SELECT pn.full_name FROM person_names pn WHERE pn.person_id = p.id ORDER BY pn.is_primary DESC LIMIT 1) AS full_name
           FROM persons p
           WHERE p.vault_id = $1 AND p.merged_into_person_id IS NULL AND p.tombstoned_at IS NULL`,
          [ctx.vaultId],
        );
        const relCountRes = await client.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM relationships WHERE vault_id = $1`,
          [ctx.vaultId],
        );
        const namesCountRes = await client.query<{ count: string }>(
          `SELECT COUNT(DISTINCT person_id)::text AS count FROM person_names WHERE vault_id = $1 AND lang_script <> 'en'`,
          [ctx.vaultId],
        );
        const rows = peopleRes.rows;
        const total = rows.length;
        const living = rows.filter((r) => r.living_status === 'LIVING').length;
        const deceased = rows.filter((r) => r.living_status === 'DECEASED').length;
        const withBirth = rows.filter((r) => Boolean(r.birth_date)).length;
        const withCity = rows.filter((r) => Boolean(r.hometown)).length;
        const bilingual = Number(namesCountRes.rows[0]?.count ?? 0);

        const cityCounts = new Map<string, number>();
        for (const r of rows) {
          if (r.hometown) cityCounts.set(r.hometown, (cityCounts.get(r.hometown) ?? 0) + 1);
        }
        const topHometowns = Array.from(cityCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([city, count]) => ({ city, count }));

        const oldest = rows
          .filter((r) => Boolean(r.birth_date))
          .sort((a, b) => (a.birth_date ?? '').localeCompare(b.birth_date ?? ''))[0] ?? null;

        const completeness = total === 0
          ? 0
          : Math.round(((withBirth + withCity + bilingual) / (total * 3)) * 100);

        return {
          total_persons: total,
          living_count: living,
          deceased_count: deceased,
          total_relationships: Number(relCountRes.rows[0]?.count ?? 0),
          bilingual_profiles: bilingual,
          completeness_score: Math.min(100, completeness),
          top_hometowns: topHometowns,
          oldest_ancestor: oldest ? { id: oldest.id, name: oldest.full_name, birth_date: oldest.birth_date } : null,
        };
      });
    },
  );

  // Pro Tools Tree Consistency & Duplicate Diagnostics (MyHeritage / Ancestry Pro Tools competitor)
  app.get(
    '/v1/vaults/:vaultId/diagnostics',
    { preHandler: [auth, requireVaultRole(pool, ['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER'])] },
    async (request) => {
      const ctx = request.rlsContext!;
      return withVaultTransaction(pool, ctx, async (client) => {
        const tierRes = await client.query<{ subscription_tier: string; has_pro_addon: boolean }>(
          `SELECT v.subscription_tier,
                  EXISTS (
                    SELECT 1 FROM audit_logs al WHERE al.vault_id = v.id AND al.action = 'ADDON_PRO_TOOLS_GRANTED'
                  ) AS has_pro_addon
           FROM vaults v WHERE v.id = $1`,
          [ctx.vaultId],
        );
        const tier = tierRes.rows[0]?.subscription_tier ?? 'FREE';
        const unlocked = tier !== 'FREE' || Boolean(tierRes.rows[0]?.has_pro_addon);

        const persons = (
          await client.query<{
            id: string;
            gender: string;
            birth_date: string | null;
            death_date: string | null;
            hometown: string | null;
            full_name: string | null;
          }>(
            `SELECT p.id, p.gender, p.birth_date::text, p.death_date::text, p.hometown,
                    (SELECT pn.full_name FROM person_names pn WHERE pn.person_id = p.id ORDER BY pn.is_primary DESC LIMIT 1) AS full_name
             FROM persons p
             WHERE p.vault_id = $1 AND p.merged_into_person_id IS NULL AND p.tombstoned_at IS NULL`,
            [ctx.vaultId],
          )
        ).rows;
        const relationships = (
          await client.query<{ id: string; rel_type: string; from_person_id: string; to_person_id: string }>(
            `SELECT id, rel_type, from_person_id, to_person_id FROM relationships WHERE vault_id = $1`,
            [ctx.vaultId],
          )
        ).rows;

        const byId = new Map(persons.map((p) => [p.id, p]));
        const issues: Array<{
          id: string;
          severity: 'HIGH' | 'MEDIUM' | 'LOW';
          category: string;
          person_id: string;
          title: string;
          detail: string;
        }> = [];

        for (const r of relationships) {
          if (r.rel_type === 'BIO_PARENT_OF') {
            const parent = byId.get(r.from_person_id);
            const child = byId.get(r.to_person_id);
            if (parent?.birth_date && child?.birth_date) {
              const py = Number(parent.birth_date.slice(0, 4));
              const cy = Number(child.birth_date.slice(0, 4));
              if (cy - py < 13) {
                issues.push({
                  id: `parent-age-${r.id}`,
                  severity: 'HIGH',
                  category: 'CHRONOLOGY',
                  person_id: child.id,
                  title: `Check parent age gap (${parent.full_name ?? 'Parent'} -> ${child.full_name ?? 'Child'})`,
                  detail: `Parent birth year ${py} vs child birth year ${cy} (${cy - py} years gap).`,
                });
              }
            }
          }
        }

        const seenNames = new Map<string, string>();
        for (const p of persons) {
          if (p.birth_date && p.death_date && p.death_date < p.birth_date) {
            issues.push({
              id: `death-before-birth-${p.id}`,
              severity: 'HIGH',
              category: 'CHRONOLOGY',
              person_id: p.id,
              title: `Death date earlier than birth (${p.full_name ?? 'Member'})`,
              detail: `Recorded ${p.birth_date} – ${p.death_date}.`,
            });
          }
          if (!p.birth_date || !p.hometown) {
            issues.push({
              id: `missing-fields-${p.id}`,
              severity: 'LOW',
              category: 'COMPLETENESS',
              person_id: p.id,
              title: `Incomplete vital details for ${p.full_name ?? 'Member'}`,
              detail: `Missing ${[!p.birth_date ? 'birth date' : null, !p.hometown ? 'hometown' : null].filter(Boolean).join(' & ')}.`,
            });
          }
          const norm = (p.full_name ?? '').trim().toLowerCase();
          if (norm) {
            const dupId = seenNames.get(`${p.gender}:${norm}`);
            if (dupId && dupId !== p.id) {
              issues.push({
                id: `dup-${p.id}`,
                severity: 'MEDIUM',
                category: 'DUPLICATE',
                person_id: p.id,
                title: `Possible duplicate profile: ${p.full_name}`,
                detail: `Matches another member with identical name & gender; review Steward merge.`,
              });
            } else {
              seenNames.set(`${p.gender}:${norm}`, p.id);
            }
          }
        }

        const visibleIssues = unlocked ? issues : issues.slice(0, 2);
        return {
          unlocked,
          total_issues: issues.length,
          locked_count: Math.max(0, issues.length - visibleIssues.length),
          issues: visibleIssues,
          health_score: Math.max(25, Math.min(100, 100 - issues.filter((i) => i.severity !== 'LOW').length * 12 - issues.length * 2)),
        };
      });
    },
  );
}

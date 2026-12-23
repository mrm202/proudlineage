import type { FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import type { BranchScope, VaultRole } from '@proudlineage/contracts';
import type { AppConfig } from './config.js';
import { withSystemTransaction, type RlsContext } from './db.js';
import { verifyAccessToken, type AccessTokenPayload } from './security.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AccessTokenPayload;
    rlsContext?: RlsContext;
  }
}

export function requireAuth(config: AppConfig) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return reply.code(401).send({ error: 'UNAUTHORIZED', message: 'Missing Bearer access token' });
    }
    try {
      const payload = verifyAccessToken(header.slice(7), config);
      request.authUser = payload;
    } catch {
      return reply.code(401).send({ error: 'TOKEN_INVALID', message: 'Access token expired or invalid' });
    }
  };
}

export function requireVaultRole(pool: pg.Pool, allowedRoles: VaultRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const user = request.authUser;
    const { vaultId } = request.params as { vaultId?: string };
    if (!user || !vaultId) {
      return reply.code(400).send({ error: 'BAD_REQUEST', message: 'Missing user or vaultId' });
    }

    const membership = await withSystemTransaction(pool, async (client) => {
      const res = await client.query<{
        role: VaultRole;
        branch_scope: BranchScope;
        branch_root_person_id: string | null;
      }>(
        `SELECT role, branch_scope, branch_root_person_id
         FROM vault_members
         WHERE vault_id = $1 AND user_id = $2`,
        [vaultId, user.sub],
      );
      return res.rows[0] ?? null;
    });

    if (!membership) {
      return reply.code(403).send({ error: 'FORBIDDEN', message: 'Not a member of this Family Vault' });
    }
    if (!allowedRoles.includes(membership.role)) {
      return reply.code(403).send({
        error: 'INSUFFICIENT_ROLE',
        message: `Role ${membership.role} cannot perform this action`,
      });
    }

    request.rlsContext = {
      vaultId,
      userId: user.sub,
      role: membership.role,
      branchScope: membership.branch_scope,
      branchRootId: membership.branch_root_person_id,
    };
  };
}

/**
 * Enforces permanent read-only mode on lapsed/cancelled vaults while preserving
 * full read, timeline viewing, and unrestricted GEDCOM 7.0 (.gdz) export.
 */
export function requireWritableVault(pool: pg.Pool) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const { vaultId } = request.params as { vaultId?: string };
    if (!vaultId) return;
    const status = await withSystemTransaction(pool, async (client) => {
      const res = await client.query<{ subscription_status: string }>(
        `SELECT subscription_status FROM vaults WHERE id = $1`,
        [vaultId],
      );
      return res.rows[0]?.subscription_status ?? null;
    });
    if (status === 'CANCELLED_READ_ONLY') {
      return reply.code(403).send({
        error: 'VAULT_READ_ONLY',
        message: 'This vault is in permanent read-only mode. Family history and GEDCOM .gdz export remain unlocked; renew to resume edits.',
      });
    }
  };
}

export async function checkOrSaveIdempotency(
  pool: pg.Pool,
  request: FastifyRequest,
  userId: string | null,
): Promise<{ hit: true; statusCode: number; body: unknown } | { hit: false; key: string | null }> {
  const key = request.headers['idempotency-key'];
  if (!key || typeof key !== 'string') {
    return { hit: false, key: null };
  }
  const existing = await withSystemTransaction(pool, async (client) => {
    const res = await client.query<{ status_code: number; response_body: unknown }>(
      `SELECT status_code, response_body FROM idempotency_keys WHERE key = $1 AND method = $2 AND path = $3`,
      [key, request.method, request.url],
    );
    return res.rows[0] ?? null;
  });
  if (existing) {
    return { hit: true, statusCode: existing.status_code, body: existing.response_body };
  }
  return { hit: false, key };
}

export async function storeIdempotencyResult(
  client: pg.PoolClient,
  key: string | null,
  request: FastifyRequest,
  userId: string | null,
  statusCode: number,
  body: unknown,
) {
  if (!key) return;
  await client.query(
    `INSERT INTO idempotency_keys (key, method, path, user_id, status_code, response_body)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     ON CONFLICT (key, method, path) DO NOTHING`,
    [key, request.method, request.url, userId, statusCode, JSON.stringify(body)],
  );
}

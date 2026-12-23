import pg from 'pg';
import type { BranchScope, VaultRole } from '@proudlineage/contracts';

export interface RlsContext {
  vaultId: string;
  userId: string;
  role: VaultRole;
  branchScope: BranchScope;
  branchRootId?: string | null;
}

export function createDbPool(databaseUrl: string, ssl: boolean): pg.Pool {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: ssl ? { rejectUnauthorized: false } : undefined,
    max: 20,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
  });
  pool.on('error', (err) => {
    console.warn('[pg-pool] idle client error recovered:', err.message);
  });
  return pool;
}

async function runSafeClientTransaction<T>(pool: pg.Pool, fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let destroyOnRelease = false;
  const emitter = client as unknown as {
    on?: (ev: string, listener: (e: Error) => void) => void;
    removeListener?: (ev: string, listener: (e: Error) => void) => void;
  };
  const onClientError = (err: Error) => {
    destroyOnRelease = true;
    console.warn('[pg-client] transient checked-out connection error:', err.message);
  };
  emitter.on?.('error', onClientError);

  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    destroyOnRelease = true;
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    emitter.removeListener?.('error', onClientError);
    client.release(destroyOnRelease);
  }
}

/**
 * Executes an atomic ACID transaction with PostgreSQL Row-Level Security (RLS)
 * context variables bound to the current vault, user, role, and branch scope.
 */
export async function withVaultTransaction<T>(
  pool: pg.Pool,
  ctx: RlsContext,
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  return runSafeClientTransaction(pool, async (client) => {
    await client.query(`SELECT set_config('app.bypass_rls', 'off', true)`);
    await client.query(`SELECT set_config('app.current_vault_id', $1, true)`, [ctx.vaultId]);
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [ctx.userId]);
    await client.query(`SELECT set_config('app.current_role', $1, true)`, [ctx.role]);
    await client.query(`SELECT set_config('app.current_branch_scope', $1, true)`, [ctx.branchScope]);
    await client.query(`SELECT set_config('app.current_branch_root_id', $1, true)`, [ctx.branchRootId ?? '']);
    return fn(client);
  });
}

/**
 * Executes a system-level transaction (auth, invites preview, takedowns, outbox)
 * with explicit app.bypass_rls = 'on' inside the transaction scope only.
 */
export async function withSystemTransaction<T>(
  pool: pg.Pool,
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  return runSafeClientTransaction(pool, async (client) => {
    await client.query(`SELECT set_config('app.bypass_rls', 'on', true)`);
    return fn(client);
  });
}

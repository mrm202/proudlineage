import * as SQLite from 'expo-sqlite';

export interface CachedGraphSnapshot {
  vaultId: string;
  graphVersion: number;
  payloadJson: string;
  updatedAt: string;
}

export interface QueuedOfflineMutation {
  id: number;
  vault_id: string;
  method: 'POST' | 'PATCH';
  path: string;
  idempotency_key: string;
  expected_version_id: number | null;
  body_json: string;
  status: 'PENDING' | 'CONFLICT_DISPUTED' | 'SYNCED';
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('proudlineage_offline.db');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS cached_vault_graphs (
          vault_id TEXT PRIMARY KEY,
          graph_version INTEGER NOT NULL,
          payload_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS offline_mutation_queue (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          vault_id TEXT NOT NULL,
          method TEXT NOT NULL,
          path TEXT NOT NULL,
          idempotency_key TEXT NOT NULL UNIQUE,
          expected_version_id INTEGER,
          body_json TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'PENDING',
          created_at TEXT NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function cacheVaultGraph(vaultId: string, graphVersion: number, payload: unknown): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO cached_vault_graphs (vault_id, graph_version, payload_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(vault_id) DO UPDATE SET graph_version = excluded.graph_version, payload_json = excluded.payload_json, updated_at = excluded.updated_at`,
    vaultId,
    graphVersion,
    JSON.stringify(payload),
    new Date().toISOString(),
  );
}

export async function readCachedVaultGraph<T>(vaultId: string): Promise<T | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ payload_json: string }>(
    `SELECT payload_json FROM cached_vault_graphs WHERE vault_id = ?`,
    vaultId,
  );
  return row ? (JSON.parse(row.payload_json) as T) : null;
}

export async function enqueueOfflineMutation(
  vaultId: string,
  method: 'POST' | 'PATCH',
  path: string,
  idempotencyKey: string,
  expectedVersionId: number | null,
  body: unknown,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR IGNORE INTO offline_mutation_queue
     (vault_id, method, path, idempotency_key, expected_version_id, body_json, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
    vaultId,
    method,
    path,
    idempotencyKey,
    expectedVersionId,
    JSON.stringify(body),
    new Date().toISOString(),
  );
}

export async function flushOfflineMutations(
  apiBaseUrl: string,
  accessToken: string,
): Promise<{ synced: number; conflictsSavedAsDisputed: number }> {
  const db = await getDb();
  const rows = await db.getAllAsync<QueuedOfflineMutation>(
    `SELECT * FROM offline_mutation_queue WHERE status = 'PENDING' ORDER BY id ASC`,
  );

  let synced = 0;
  let conflictsSavedAsDisputed = 0;

  for (const row of rows) {
    try {
      const resp = await fetch(`${apiBaseUrl}${row.path}`, {
        method: row.method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          'Idempotency-Key': row.idempotency_key,
        },
        body: row.body_json,
      });

      if (resp.status === 409) {
        // OCC conflict already preserved non-destructively on server as DISPUTED assertion
        await db.runAsync(`UPDATE offline_mutation_queue SET status = 'CONFLICT_DISPUTED' WHERE id = ?`, row.id);
        conflictsSavedAsDisputed++;
      } else if (resp.ok) {
        await db.runAsync(`UPDATE offline_mutation_queue SET status = 'SYNCED' WHERE id = ?`, row.id);
        synced++;
      }
    } catch {
      // Offline: keep PENDING for next connectivity window
      break;
    }
  }

  return { synced, conflictsSavedAsDisputed };
}

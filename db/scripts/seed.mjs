import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedFile = path.resolve(__dirname, '../seed/demo_vault.sql');

async function run() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is required.');
    process.exit(1);
  }
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: process.env.PG_SSL === 'true' || databaseUrl.includes('supabase') ? { rejectUnauthorized: false } : undefined,
  });
  try {
    const sql = await fs.readFile(seedFile, 'utf8');
    await pool.query(sql);
    console.log('Seeded demo Sharma-Kapoor family vault cleanly.');
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

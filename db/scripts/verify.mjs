import pg from 'pg';

async function run() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('DATABASE_URL is required.');
    process.exit(1);
  }
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: process.env.PG_SSL === 'true' || databaseUrl.includes('supabase') ? { rejectUnauthorized: false } : undefined,
  });

  try {
    await pool.query('BEGIN');
    await pool.query("SET LOCAL app.bypass_rls = 'on'");
    const res = await pool.query(`
      SELECT
        v.id,
        v.name,
        v.terminology_pack,
        (SELECT COUNT(*)::int FROM persons p WHERE p.vault_id = v.id) AS persons,
        (SELECT COUNT(*)::int FROM person_names pn WHERE pn.vault_id = v.id) AS person_names,
        (SELECT COUNT(*)::int FROM relationships r WHERE r.vault_id = v.id) AS relationships,
        (SELECT COUNT(*)::int FROM life_events le WHERE le.vault_id = v.id) AS life_events
      FROM vaults v
      ORDER BY v.id
    `);
    await pool.query('COMMIT');
    console.table(res.rows);
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

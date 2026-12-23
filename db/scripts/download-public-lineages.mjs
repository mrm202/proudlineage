import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedDir = path.resolve(__dirname, '../seed');

const WIKIDATA_ENDPOINT = 'https://query.wikidata.org/sparql';

const LINEAGE_SEEDS = [
  {
    vaultId: '20000000-0000-4000-8000-000000000101',
    vaultName: 'Tagore Historical Lineage (Wikidata CC0)',
    rootQid: 'wd:Q7241', // Rabindranath Tagore
    pack: 'hi-IN-north',
  },
  {
    vaultId: '20000000-0000-4000-8000-000000000102',
    vaultName: 'Bhonsle Maratha Dynasty (Wikidata CC0)',
    rootQid: 'wd:Q207405', // Shivaji
    pack: 'mr-IN',
  },
];

function qidToUuid(vaultSalt, qidUri) {
  const hash = crypto.createHash('sha256').update(`${vaultSalt}:${qidUri}`).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function cleanIsoDate(raw) {
  if (!raw) return null;
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
  return m ? m[1] : null;
}

async function runSparql(sparql) {
  const url = `${WIKIDATA_ENDPOINT}?format=json&query=${encodeURIComponent(sparql)}`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'ProudLineage/3.0 (public-historical-lineage-importer)',
      Accept: 'application/sparql-results+json',
    },
  });
  if (!resp.ok) {
    throw new Error(`Wikidata SPARQL error ${resp.status}: ${await resp.text()}`);
  }
  return resp.json();
}

async function queryWikidataLineage(rootQid) {
  // Fast 2-round iterative BFS using VALUES ?seed (avoids SPARQL path timeouts)
  // Strictly requires death date (?dod) so ONLY deceased public historical figures are downloaded.
  let frontier = [rootQid];
  const visited = new Set([rootQid]);
  const allBindings = [];

  for (let round = 0; round < 2 && frontier.length > 0; round++) {
    const values = frontier.slice(0, 25).join(' ');
    const sparql = `
      SELECT DISTINCT ?person ?labelEn ?labelHi ?gender ?dob ?dod ?birthPlaceLabel ?father ?mother ?spouse WHERE {
        {
          VALUES ?person { ${values} }
        } UNION {
          VALUES ?seed { ${values} }
          ?seed wdt:P22|wdt:P25|wdt:P40|wdt:P26 ?person .
        }
        ?person wdt:P570 ?dod .
        OPTIONAL { ?person rdfs:label ?labelEn FILTER(LANG(?labelEn) = "en") }
        OPTIONAL { ?person rdfs:label ?labelHi FILTER(LANG(?labelHi) = "hi") }
        OPTIONAL { ?person wdt:P21 ?gender . }
        OPTIONAL { ?person wdt:P569 ?dob . }
        OPTIONAL {
          ?person wdt:P19 ?birthPlace .
          ?birthPlace rdfs:label ?birthPlaceLabel FILTER(LANG(?birthPlaceLabel) = "en")
        }
        OPTIONAL { ?person wdt:P22 ?father . ?father wdt:P570 ?fDod . }
        OPTIONAL { ?person wdt:P25 ?mother . ?mother wdt:P570 ?mDod . }
        OPTIONAL { ?person wdt:P26 ?spouse . ?spouse wdt:P570 ?sDod . }
      }
      LIMIT 200
    `;
    const data = await runSparql(sparql);
    const rows = data.results?.bindings ?? [];
    allBindings.push(...rows);

    const nextFrontier = [];
    for (const r of rows) {
      for (const field of ['person', 'father', 'mother', 'spouse']) {
        const uri = r[field]?.value;
        if (!uri) continue;
        const qid = `wd:${uri.split('/').pop()}`;
        if (!visited.has(qid)) {
          visited.add(qid);
          nextFrontier.push(qid);
        }
      }
    }
    frontier = nextFrontier;
  }

  return { results: { bindings: allBindings } };
}

function escSql(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function buildPublicDataset() {
  const systemUserId = '10000000-0000-4000-8000-000000000001';
  const vaults = [];
  const sqlLines = [
    '-- Auto-generated from Wikidata CC0 Public Domain Historical Lineages (strictly deceased figures)',
    'BEGIN;',
    "SET LOCAL app.bypass_rls = 'on';",
    `INSERT INTO users (id, email, display_name, preferred_locale, is_adult_verified, adult_verification_method, birth_year)`,
    `VALUES ('${systemUserId}', 'curator@proudlineage.example', 'Public Historical Curator', 'en-IN', TRUE, 'SELF_ATTESTED_18_PLUS', 1990)`,
    `ON CONFLICT (id) DO NOTHING;`,
  ];

  for (const seed of LINEAGE_SEEDS) {
    console.log(`Downloading public historical lineage for ${seed.vaultName} (${seed.rootQid})...`);
    const raw = await queryWikidataLineage(seed.rootQid);
    const bindings = raw.results?.bindings ?? [];

    const personMap = new Map();
    const bioEdges = new Set();
    const spouseEdges = new Set();

    for (const row of bindings) {
      const uri = row.person?.value;
      if (!uri) continue;
      const pid = qidToUuid(seed.vaultId, uri);
      if (!personMap.has(pid)) {
        const gUri = row.gender?.value ?? '';
        const gender = gUri.endsWith('Q6581097') ? 'M' : gUri.endsWith('Q6581072') ? 'F' : 'U';
        personMap.set(pid, {
          id: pid,
          wikidataUri: uri,
          nameEn: row.labelEn?.value ?? uri.split('/').pop(),
          nameHi: row.labelHi?.value ?? null,
          gender,
          birthDate: cleanIsoDate(row.dob?.value),
          deathDate: cleanIsoDate(row.dod?.value),
          hometown: row.birthPlaceLabel?.value ?? null,
        });
      }
    }

    for (const row of bindings) {
      const uri = row.person?.value;
      if (!uri) continue;
      const childId = qidToUuid(seed.vaultId, uri);
      if (row.father?.value) {
        const fid = qidToUuid(seed.vaultId, row.father.value);
        if (personMap.has(fid) && fid !== childId) bioEdges.add(`${fid}|${childId}`);
      }
      if (row.mother?.value) {
        const mid = qidToUuid(seed.vaultId, row.mother.value);
        if (personMap.has(mid) && mid !== childId) bioEdges.add(`${mid}|${childId}`);
      }
      if (row.spouse?.value) {
        const sid = qidToUuid(seed.vaultId, row.spouse.value);
        if (personMap.has(sid) && sid !== childId) {
          const [a, b] = childId < sid ? [childId, sid] : [sid, childId];
          spouseEdges.add(`${a}|${b}`);
        }
      }
    }

    const persons = Array.from(personMap.values());
    // Enforce max 2 bio parents per child for DB constraint safety
    const parentCount = new Map();
    const filteredBio = [];
    for (const pair of bioEdges) {
      const [fromId, toId] = pair.split('|');
      const cnt = parentCount.get(toId) ?? 0;
      if (cnt >= 2) continue;
      parentCount.set(toId, cnt + 1);
      filteredBio.push({ fromId, toId });
    }
    const spouses = Array.from(spouseEdges).map((p) => {
      const [a, b] = p.split('|');
      return { fromId: a, toId: b };
    });

    vaults.push({ ...seed, persons, bioRelationships: filteredBio, spouseRelationships: spouses });

    sqlLines.push(
      `INSERT INTO vaults (id, name, graph_version, terminology_pack, subscription_tier, billing_market, encrypted_dek, created_by)`,
      `VALUES ('${seed.vaultId}', ${escSql(seed.vaultName)}, 1, '${seed.pack}', 'HOUSEHOLD_VAULT', 'IN', 'public-historical-vault-dek', '${systemUserId}')`,
      `ON CONFLICT (id) DO NOTHING;`,
      `INSERT INTO vault_members (vault_id, user_id, role, branch_scope, two_fa_enabled)`,
      `VALUES ('${seed.vaultId}', '${systemUserId}', 'STEWARD', 'ALL', TRUE)`,
      `ON CONFLICT (vault_id, user_id) DO NOTHING;`,
    );

    for (const p of persons) {
      sqlLines.push(
        `INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)`,
        `VALUES ('${p.id}', '${seed.vaultId}', '${p.gender}', 'DECEASED', 'PUBLIC_DECEASED', ${escSql(p.birthDate)}, ${escSql(p.deathDate)}, ${escSql(p.hometown)}, '${systemUserId}')`,
        `ON CONFLICT (id) DO NOTHING;`,
        `INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)`,
        `VALUES ('${seed.vaultId}', '${p.id}', 'BIRTH', 'en', ${escSql(p.nameEn)}, TRUE)`,
        `ON CONFLICT DO NOTHING;`,
      );
      if (p.nameHi) {
        sqlLines.push(
          `INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)`,
          `VALUES ('${seed.vaultId}', '${p.id}', 'BIRTH', 'hi-Deva', ${escSql(p.nameHi)}, FALSE)`,
          `ON CONFLICT DO NOTHING;`,
        );
      }
    }

    for (const edge of filteredBio) {
      const rid = qidToUuid(seed.vaultId, `bio:${edge.fromId}:${edge.toId}`);
      sqlLines.push(
        `INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)`,
        `VALUES ('${rid}', '${seed.vaultId}', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '${edge.fromId}', '${edge.toId}', 'ACTIVE', '${systemUserId}')`,
        `ON CONFLICT (id) DO NOTHING;`,
      );
    }

    for (const sp of spouses) {
      const rid = qidToUuid(seed.vaultId, `sp:${sp.fromId}:${sp.toId}`);
      sqlLines.push(
        `INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)`,
        `VALUES ('${rid}', '${seed.vaultId}', 'PARTNERSHIP', 'SPOUSE_OF', '${sp.fromId}', '${sp.toId}', 'ENDED_DEATH', '${systemUserId}')`,
        `ON CONFLICT (id) DO NOTHING;`,
      );
    }
  }

  sqlLines.push('COMMIT;');

  const jsonPath = path.join(seedDir, 'public_historical_lineages.json');
  const sqlPath = path.join(seedDir, 'public_historical_lineages.sql');
  await fs.writeFile(jsonPath, JSON.stringify({ generatedAt: new Date().toISOString(), source: 'Wikidata CC0', vaults }, null, 2));
  await fs.writeFile(sqlPath, sqlLines.join('\n') + '\n');

  console.log(`Saved ${vaults.length} historical vaults (${vaults.reduce((s, v) => s + v.persons.length, 0)} deceased historical persons) to:`);
  console.log(`  - ${jsonPath}`);
  console.log(`  - ${sqlPath}`);

  if (process.env.DATABASE_URL) {
    console.log('DATABASE_URL detected — populating PostgreSQL / Supabase...');
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.PG_SSL === 'true' || process.env.DATABASE_URL.includes('supabase') ? { rejectUnauthorized: false } : undefined,
    });
    try {
      await pool.query(sqlLines.join('\n'));
      console.log('Successfully populated PostgreSQL / Supabase with real public historical lineages!');
    } finally {
      await pool.end();
    }
  } else {
    console.log('No DATABASE_URL set in environment; skipping database insert. Set DATABASE_URL to push directly to Supabase Postgres.');
  }
}

buildPublicDataset().catch((err) => {
  console.error('Public lineage download failed:', err);
  process.exit(1);
});

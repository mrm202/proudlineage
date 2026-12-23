import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type pg from 'pg';
import { assertProductionConfig, loadConfig } from '../config.js';
import {
  base32Decode,
  base32Encode,
  generateTotpCode,
  generateTotpSecret,
  generateWrappedDek,
  issueAccessToken,
  verifyAccessToken,
  verifyAppleIdToken,
  verifyStripeWebhookSignature,
} from '../security.js';
import { buildServer } from '../server.js';
import { buildOpenApiSpec } from '@proudlineage/contracts';

function createMockTransactionalPool(
  handler: (sql: string, params?: unknown[]) => { rows: Record<string, unknown>[]; rowCount?: number },
): pg.Pool {
  const client = {
    query: async (sql: string, params?: unknown[]) => {
      const normalized = sql.trim().toUpperCase();
      if (
        normalized === 'BEGIN' ||
        normalized === 'COMMIT' ||
        normalized === 'ROLLBACK' ||
        normalized.startsWith('SELECT SET_CONFIG')
      ) {
        return { rows: [], rowCount: 0 };
      }
      const res = handler(sql, params);
      return { rows: res.rows, rowCount: res.rowCount ?? res.rows.length };
    },
    release: () => undefined,
  };
  return {
    connect: async () => client,
    query: async (sql: string, params?: unknown[]) => client.query(sql, params),
  } as unknown as pg.Pool;
}

describe('Core API Production Security, Contracts & HTTP Integration', () => {
  it('wraps per-vault DEKs and issues/verifies 15-min JWT tokens', () => {
    const cfg = loadConfig({});
    const wrapped = generateWrappedDek(cfg.kmsMasterKeyHex);
    assert.equal(wrapped.split(':').length, 3);

    const token = issueAccessToken({ sub: 'user-1', displayName: 'Aarav', twoFaVerified: true }, cfg);
    const verified = verifyAccessToken(token, cfg);
    assert.equal(verified.sub, 'user-1');
    assert.equal(verified.twoFaVerified, true);
  });

  it('rejects default secrets when NODE_ENV=production', () => {
    const cfg = loadConfig({});
    assert.throws(() => assertProductionConfig(cfg), /Production configuration validation failed/);
  });

  it('verifies Stripe HMAC-SHA256 webhook signatures with replay window', () => {
    const secret = 'whsec_test_secret_12345';
    const rawBody = JSON.stringify({ type: 'checkout.session.completed' });
    const ts = Math.floor(Date.now() / 1000);
    const sig = crypto.createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');

    assert.equal(verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${sig}`, secret), true);
    assert.equal(verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${'0'.repeat(64)}`, secret), false);
    assert.equal(verifyStripeWebhookSignature(rawBody, `t=${ts - 900},v1=${sig}`, secret), false);
  });

  it('generates RFC 6238 base32 TOTP codes compatible with authenticator apps', () => {
    const secret = base32Encode(Buffer.from('12345678901234567890', 'ascii'));
    assert.equal(secret, 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    assert.deepEqual(base32Decode(secret), Buffer.from('12345678901234567890', 'ascii'));
    assert.equal(generateTotpCode(secret, 0, 59_000), '287082');
    assert.equal(generateTotpCode(secret, 0, 1_111_111_109_000), '081804');
    const generated = generateTotpSecret();
    assert.match(generated, /^[A-Z2-7]{32}$/);
  });

  it('verifies Apple identity tokens against JWKS signatures and rejects forged tokens', async () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = { ...(publicKey.export({ format: 'jwk' }) as Record<string, unknown>), kid: 'test-kid', alg: 'RS256', use: 'sig' };
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ keys: [jwk] }), { status: 200, headers: { 'Content-Type': 'application/json' } })) as typeof fetch;

    const header = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'test-kid' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        iss: 'https://appleid.apple.com',
        email: 'elder@example.com',
        email_verified: 'true',
        exp: Math.floor(Date.now() / 1000) + 600,
      }),
    ).toString('base64url');
    const sign = crypto.sign('RSA-SHA256', Buffer.from(`${header}.${payload}`), privateKey).toString('base64url');
    const valid = await verifyAppleIdToken(`${header}.${payload}.${sign}`, fetchImpl);
    assert.equal(valid?.email, 'elder@example.com');
    assert.equal(valid?.emailVerified, true);

    const forgedSig = Buffer.alloc(256, 1).toString('base64url');
    assert.equal(await verifyAppleIdToken(`${header}.${payload}.${forgedSig}`, fetchImpl), null);
  });

  it('generates OpenAPI 3.1 contract covering all required resource namespaces & endpoints', () => {
    const spec = buildOpenApiSpec();
    assert.equal(spec.openapi, '3.1.0');
    const paths = Object.keys(spec.paths);
    for (const prefix of ['/v1/auth', '/v1/vaults', '/v1/kinship', '/v1/invites', '/v1/takedown']) {
      assert.ok(paths.some((p) => p.startsWith(prefix)), `Missing path prefix ${prefix}`);
    }
    assert.ok(paths.includes('/v1/vaults/{vaultId}/search'));
    assert.ok(paths.includes('/v1/takedown/{ticketId}'));
    assert.ok(paths.includes('/v1/auth/adult-verify/digilocker'));
  });

  it('serves Helmet security headers, structured Zod 400 errors, and 60-sec Kinship Calculator via Fastify inject', async () => {
    const mockPool = createMockTransactionalPool((sql) => {
      if (sql.includes('NOW()')) return { rows: [{ db_time: new Date().toISOString() }] };
      return { rows: [] };
    });
    const app = buildServer(mockPool, loadConfig({}), null);

    const badRes = await app.inject({
      method: 'POST',
      url: '/v1/kinship/calculate',
      payload: { steps: [] },
    });
    assert.equal(badRes.statusCode, 400);
    assert.equal(badRes.json().error, 'VALIDATION_ERROR');
    assert.equal(badRes.headers['x-content-type-options'], 'nosniff');

    const okRes = await app.inject({
      method: 'POST',
      url: '/v1/kinship/calculate',
      payload: { steps: ['FATHER', 'ELDER_BROTHER', 'WIFE'], terminology_pack: 'hi-IN-north' },
    });
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.json().primary.titleLatin, 'Tai');
    await app.close();
  });

  it('rejects underage DigiLocker adult-verify checks per DPDP Rule 10', async () => {
    const cfg = loadConfig({});
    const token = issueAccessToken({ sub: '00000000-0000-4000-8000-000000000010', displayName: 'Test', twoFaVerified: true }, cfg);
    const mockPool = createMockTransactionalPool(() => ({ rows: [] }));
    const app = buildServer(mockPool, cfg, null);

    const res = await app.inject({
      method: 'POST',
      url: '/v1/auth/adult-verify/digilocker',
      headers: { authorization: `Bearer ${token}` },
      payload: { virtual_token: 'DL-VIRTUAL-TOKEN-1234', birth_year: new Date().getUTCFullYear() - 15 },
    });
    assert.equal(res.statusCode, 403);
    assert.equal(res.json().error, 'MINOR_ACCOUNT_PROHIBITED');
    await app.close();
  });

  it('enforces CANCELLED_READ_ONLY vault lock on mutations while permitting reads', async () => {
    const cfg = loadConfig({});
    const userId = '00000000-0000-4000-8000-000000000010';
    const vaultId = '20000000-0000-4000-8000-000000000001';
    const token = issueAccessToken({ sub: userId, displayName: 'Steward', twoFaVerified: true }, cfg);

    const mockPool = createMockTransactionalPool((sql) => {
      if (sql.includes('FROM vault_members')) {
        return { rows: [{ role: 'STEWARD', branch_scope: 'ALL', branch_root_person_id: null }] };
      }
      if (sql.includes('SELECT subscription_status FROM vaults')) {
        return { rows: [{ subscription_status: 'CANCELLED_READ_ONLY' }] };
      }
      return { rows: [] };
    });

    const app = buildServer(mockPool, cfg, null);
    const res = await app.inject({
      method: 'PATCH',
      url: `/v1/vaults/${vaultId}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { display_qualifier_mode: 'DISTINGUISH_QUALIFIER' },
    });
    assert.equal(res.statusCode, 403);
    assert.equal(res.json().error, 'VAULT_READ_ONLY');
    await app.close();
  });

  it('converts OCC stale version edits into HTTP 409 + DISPUTED assertion for human review', async () => {
    const cfg = loadConfig({});
    const userId = '00000000-0000-4000-8000-000000000010';
    const vaultId = '20000000-0000-4000-8000-000000000001';
    const relId = '30000000-0000-4000-8000-000000000099';
    const token = issueAccessToken({ sub: userId, displayName: 'Editor', twoFaVerified: true }, cfg);

    const mockPool = createMockTransactionalPool((sql) => {
      if (sql.includes('FROM vault_members')) {
        return { rows: [{ role: 'EDITOR', branch_scope: 'ALL', branch_root_person_id: null }] };
      }
      if (sql.includes('SELECT subscription_status FROM vaults')) {
        return { rows: [{ subscription_status: 'ACTIVE' }] };
      }
      if (sql.includes('SELECT version_id FROM relationships')) {
        return { rows: [{ version_id: 4 }] };
      }
      if (sql.includes('INSERT INTO assertions')) {
        return {
          rows: [
            {
              id: '40000000-0000-4000-8000-000000000001',
              entity_type: 'RELATIONSHIP',
              entity_id: relId,
              status: 'DISPUTED',
              source_type: 'CONFLICT_OCC',
            },
          ],
        };
      }
      return { rows: [] };
    });

    const app = buildServer(mockPool, cfg, null);
    const res = await app.inject({
      method: 'PATCH',
      url: `/v1/vaults/${vaultId}/relationships/${relId}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { expected_version_id: 2, historical_status: 'ENDED_DIVORCE' },
    });
    assert.equal(res.statusCode, 409);
    const body = res.json();
    assert.equal(body.error, 'VERSION_CONFLICT');
    assert.equal(body.current_version_id, 4);
    assert.equal(body.assertion.status, 'DISPUTED');
    await app.close();
  });

  it('enforces FREE tier 75-person limit with HTTP 402 QUOTA_EXCEEDED', async () => {
    const cfg = loadConfig({});
    const userId = '00000000-0000-4000-8000-000000000010';
    const vaultId = '20000000-0000-4000-8000-000000000001';
    const token = issueAccessToken({ sub: userId, displayName: 'Steward', twoFaVerified: true }, cfg);

    const mockPool = createMockTransactionalPool((sql) => {
      if (sql.includes('FROM vault_members')) {
        return { rows: [{ role: 'STEWARD', branch_scope: 'ALL', branch_root_person_id: null }] };
      }
      if (sql.includes('SELECT subscription_status FROM vaults')) {
        return { rows: [{ subscription_status: 'ACTIVE' }] };
      }
      if (sql.includes('FROM idempotency_keys')) {
        return { rows: [] };
      }
      if (sql.includes('active_count')) {
        return { rows: [{ subscription_tier: 'FREE', active_count: '75' }] };
      }
      return { rows: [] };
    });

    const app = buildServer(mockPool, cfg, null);
    const res = await app.inject({
      method: 'POST',
      url: `/v1/vaults/${vaultId}/persons`,
      headers: { authorization: `Bearer ${token}`, 'idempotency-key': 'quota-test-1' },
      payload: {
        gender: 'M',
        living_status: 'LIVING',
        privacy_class: 'FAMILY_LIVING',
        names: [{ name_type: 'BIRTH', lang_script: 'en', full_name: 'Relative 76', is_primary: true }],
      },
    });
    assert.equal(res.statusCode, 402);
    assert.equal(res.json().error, 'QUOTA_EXCEEDED');
    assert.equal(res.json().limit, 75);
    await app.close();
  });

  it('gates multi-editor & BRANCH_ONLY ACLs on FREE tier with HTTP 402 QUOTA_EXCEEDED', async () => {
    const cfg = loadConfig({});
    const userId = '00000000-0000-4000-8000-000000000010';
    const vaultId = '20000000-0000-4000-8000-000000000001';
    const memberId = '50000000-0000-4000-8000-000000000002';
    const token = issueAccessToken({ sub: userId, displayName: 'Steward', twoFaVerified: true }, cfg);

    const mockPool = createMockTransactionalPool((sql) => {
      if (sql.includes('FROM vault_members vm')) {
        return { rows: [] };
      }
      if (sql.includes('FROM vault_members')) {
        return { rows: [{ role: 'STEWARD', branch_scope: 'ALL', branch_root_person_id: null }] };
      }
      if (sql.includes('SELECT subscription_status FROM vaults')) {
        return { rows: [{ subscription_status: 'ACTIVE' }] };
      }
      if (sql.includes('editor_count')) {
        return { rows: [{ subscription_tier: 'FREE', editor_count: '1' }] };
      }
      return { rows: [] };
    });

    const app = buildServer(mockPool, cfg, null);
    const res = await app.inject({
      method: 'PATCH',
      url: `/v1/vaults/${vaultId}/members/${memberId}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { role: 'EDITOR', branch_scope: 'BRANCH_ONLY' },
    });
    assert.equal(res.statusCode, 402);
    assert.equal(res.json().error, 'QUOTA_EXCEEDED');
    assert.equal(res.json().quota_type, 'EDITORS_AND_BRANCH_ACL');
    await app.close();
  });

  it('caps Pro Tools tree diagnostics to 2 preview issues on FREE tier', async () => {
    const cfg = loadConfig({});
    const userId = '00000000-0000-4000-8000-000000000010';
    const vaultId = '20000000-0000-4000-8000-000000000001';
    const token = issueAccessToken({ sub: userId, displayName: 'Steward', twoFaVerified: true }, cfg);

    const mockPool = createMockTransactionalPool((sql) => {
      if (sql.includes('FROM vault_members')) {
        return { rows: [{ role: 'STEWARD', branch_scope: 'ALL', branch_root_person_id: null }] };
      }
      if (sql.includes('has_pro_addon')) {
        return { rows: [{ subscription_tier: 'FREE', has_pro_addon: false }] };
      }
      if (sql.includes('FROM persons p')) {
        return {
          rows: [
            { id: 'p1', gender: 'M', birth_date: '2010-01-01', death_date: '2005-01-01', hometown: null, full_name: 'Dup Name' },
            { id: 'p2', gender: 'M', birth_date: null, death_date: null, hometown: null, full_name: 'Dup Name' },
            { id: 'p3', gender: 'F', birth_date: null, death_date: null, hometown: null, full_name: 'Another Member' },
          ],
        };
      }
      return { rows: [] };
    });

    const app = buildServer(mockPool, cfg, null);
    const res = await app.inject({
      method: 'GET',
      url: `/v1/vaults/${vaultId}/diagnostics`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.unlocked, false);
    assert.equal(body.issues.length, 2);
    assert.ok(body.locked_count >= 2);
    await app.close();
  });

  it('serves paginated /v1/india/surnames and /v1/india/casts endpoints', async () => {
    const cfg = loadConfig({});
    const mockPool = createMockTransactionalPool(() => ({ rows: [] }));
    const app = buildServer(mockPool, cfg, null);

    const sRes = await app.inject({ method: 'GET', url: '/v1/india/surnames?q=kulkarni&limit=10&page=1' });
    assert.equal(sRes.statusCode, 200);
    const sBody = sRes.json();
    assert.equal(typeof sBody.totalCatalog, 'number');
    assert.equal(typeof sBody.total, 'number');
    assert.ok(Array.isArray(sBody.items));

    const cRes = await app.inject({ method: 'GET', url: '/v1/india/casts?q=maratha&limit=10&page=1' });
    assert.equal(cRes.statusCode, 200);
    const cBody = cRes.json();
    assert.equal(typeof cBody.totalCatalog, 'number');
    assert.equal(typeof cBody.total, 'number');
    assert.ok(Array.isArray(cBody.items));

    await app.close();
  });
});

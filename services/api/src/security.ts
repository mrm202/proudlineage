import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type pg from 'pg';
import type { AppConfig } from './config.js';

export interface AccessTokenPayload {
  sub: string;
  displayName: string;
  twoFaVerified: boolean;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  return crypto.timingSafeEqual(Buffer.from(aHex, 'hex'), Buffer.from(bHex, 'hex'));
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  sigHeader: string,
  webhookSecret: string,
  toleranceSeconds = 300,
): boolean {
  const parts = Object.fromEntries(
    sigHeader.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    }),
  );
  const timestamp = Number(parts.t);
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > toleranceSeconds) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(`${timestamp}.${rawBody}`).digest('hex');
  return timingSafeHexEqual(expected, v1);
}

export function generateWrappedDek(kmsMasterKeyHex: string): string {
  const dek = crypto.randomBytes(32);
  const key = Buffer.from(kmsMasterKeyHex.slice(0, 64), 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(dek), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function issueAccessToken(payload: AccessTokenPayload, config: AppConfig): string {
  // Short-lived 15-minute JWT access tokens per Version 3.0 Spec
  return jwt.sign(payload, config.jwtAccessSecret, { expiresIn: '15m' });
}

export function verifyAccessToken(token: string, config: AppConfig): AccessTokenPayload {
  return jwt.verify(token, config.jwtAccessSecret) as AccessTokenPayload;
}

export function issueRefreshTokenString(): string {
  return crypto.randomBytes(48).toString('base64url');
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(encoded: string): Buffer {
  const clean = encoded.toUpperCase().replace(/=+$/g, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) {
      throw new Error('Invalid base32 secret');
    }
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  // 160-bit RFC 4226 recommended secret, base32 encoded for authenticator apps
  return base32Encode(crypto.randomBytes(20));
}

/**
 * RFC 6238 TOTP (HMAC-SHA1, 30s period, 6 digits). Secret must be base32 encoded,
 * matching the format emitted in otpauth:// URIs for authenticator apps.
 */
export function generateTotpCode(secretBase32: string, stepOffset = 0, nowMs = Date.now()): string {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(nowMs / 1000 / 30) + stepOffset;
  const buf = Buffer.alloc(8);
  buf.writeBigInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = ((hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
  return code;
}

export interface AppleIdentityClaims {
  email: string;
  emailVerified: boolean;
  sub?: string;
}

interface AppleJwk {
  kid: string;
  kty: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
  [key: string]: unknown;
}

let appleJwksCache: { keys: AppleJwk[]; fetchedAt: number } | null = null;

/**
 * Verifies a Sign in with Apple identity token (RS256 JWT) against Apple's
 * published JWKS. Decoding without signature verification would allow anyone
 * to forge an identity token for an arbitrary email address.
 */
export async function verifyAppleIdToken(
  idToken: string,
  fetchImpl: typeof fetch = fetch,
): Promise<AppleIdentityClaims | null> {
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    let keys: AppleJwk[];
    if (appleJwksCache && Date.now() - appleJwksCache.fetchedAt < 60 * 60 * 1000) {
      keys = appleJwksCache.keys;
    } else {
      const resp = await fetchImpl('https://appleid.apple.com/auth/keys', {
        signal: AbortSignal.timeout(5000),
      });
      if (!resp.ok) return null;
      const body = (await resp.json()) as { keys?: AppleJwk[] };
      keys = Array.isArray(body.keys) ? body.keys : [];
      appleJwksCache = { keys, fetchedAt: Date.now() };
    }

    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk || jwk.kty !== 'RSA' || !jwk.n || !jwk.e) return null;

    const publicKey = crypto.createPublicKey({ key: jwk as crypto.JsonWebKey, format: 'jwk' });
    const signatureValid = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${parts[0]}.${parts[1]}`),
      publicKey,
      Buffer.from(parts[2], 'base64url'),
    );
    if (!signatureValid) return null;

    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      iss?: string;
      email?: string;
      email_verified?: string | boolean;
      exp?: number;
    };
    if (claims.iss !== 'https://appleid.apple.com') return null;
    if (!claims.exp || claims.exp * 1000 <= Date.now()) return null;
    if (!claims.email) return null;
    return {
      email: claims.email,
      emailVerified: claims.email_verified === true || claims.email_verified === 'true',
    };
  } catch {
    return null;
  }
}

export async function recordComplianceAuditLog(
  client: pg.PoolClient,
  params: {
    vaultId?: string | null;
    actorUserId?: string | null;
    action: string;
    resourceType: string;
    resourceId?: string | null;
    ipAddress?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  // CERT-In 180-day + DPDP Rule 8(3) minimum 1-year retention in isolated audit_logs
  const ipHash = params.ipAddress ? sha256Hex(params.ipAddress) : null;
  await client.query(
    `INSERT INTO audit_logs (vault_id, actor_user_id, action, resource_type, resource_id, ip_hash, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      params.vaultId ?? null,
      params.actorUserId ?? null,
      params.action,
      params.resourceType,
      params.resourceId ?? null,
      ipHash,
      JSON.stringify(params.metadata ?? {}),
    ],
  );
}

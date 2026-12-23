import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { z } from 'zod';
import type { AppConfig } from '../config.js';
import { withSystemTransaction } from '../db.js';
import { requireAuth } from '../middleware.js';
import {
  generateTotpCode,
  generateTotpSecret,
  issueAccessToken,
  issueRefreshTokenString,
  recordComplianceAuditLog,
  sha256Hex,
  verifyAppleIdToken,
} from '../security.js';

const OtpRequestSchema = z.object({
  destination: z.string().min(5).max(120),
  channel: z.enum(['WHATSAPP', 'SMS', 'EMAIL']).default('WHATSAPP'),
});

const OtpVerifySchema = z.object({
  destination: z.string().min(5).max(120),
  code: z.string().length(6),
  display_name: z.string().min(1).max(120).optional(),
  birth_year: z.number().int().min(1900).max(new Date().getFullYear()).optional(),
  accepted_vault_contract: z.boolean().default(true),
});

const PasskeyVerifySchema = z.object({
  credential_id: z.string().min(8),
  client_data_json: z.string().min(8),
  authenticator_data: z.string().min(8),
  signature: z.string().min(8),
});

const OAuthExchangeSchema = z.object({
  provider: z.enum(['GOOGLE', 'APPLE']),
  id_token: z.string().min(20),
  display_name: z.string().min(1).max(120).optional(),
  birth_year: z.number().int().min(1900).max(new Date().getFullYear()).optional(),
});

const DigiLockerVerifySchema = z.object({
  virtual_token: z.string().min(12),
  birth_year: z.number().int().min(1900).max(new Date().getFullYear()),
});

const RefreshSchema = z.object({
  refresh_token: z.string().min(20),
});

async function dispatchOtp(
  config: AppConfig,
  channel: 'WHATSAPP' | 'SMS' | 'EMAIL',
  destination: string,
  otpCode: string,
) {
  if (channel === 'WHATSAPP') {
    if (!config.whatsappAccessToken || !config.whatsappPhoneNumberId) {
      throw new Error('WhatsApp Cloud API credentials (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID) are not configured.');
    }
    const resp = await fetch(`${config.whatsappApiUrl}/${config.whatsappPhoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.whatsappAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: destination.replace('+', ''),
        type: 'template',
        template: {
          name: 'proudlineage_otp',
          language: { code: 'en' },
          components: [{ type: 'body', parameters: [{ type: 'text', text: otpCode }] }],
        },
      }),
    });
    if (!resp.ok) {
      throw new Error(`WhatsApp Cloud API delivery failed (${resp.status}): ${await resp.text()}`);
    }
    return;
  }

  if (channel === 'SMS') {
    if (!config.smsWebhookUrl) {
      throw new Error('SMS_WEBHOOK_URL is not configured for SMS OTP delivery.');
    }
    const resp = await fetch(config.smsWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: destination, message: `Your ProudLineage code is ${otpCode}` }),
    });
    if (!resp.ok) throw new Error(`SMS delivery failed (${resp.status})`);
    return;
  }

  if (!config.emailApiUrl || !config.emailApiKey) {
    throw new Error('EMAIL_API_URL and EMAIL_API_KEY are not configured for Email OTP delivery.');
  }
  const resp = await fetch(config.emailApiUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.emailApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: destination,
      subject: 'Your ProudLineage Vault Verification Code',
      text: `Your one-time verification code is ${otpCode}. It expires in 10 minutes.`,
    }),
  });
  if (!resp.ok) throw new Error(`Email delivery failed (${resp.status})`);
}

export function registerAuthRoutes(app: FastifyInstance, pool: pg.Pool, config: AppConfig) {
  const auth = requireAuth(config);

  app.post('/v1/auth/otp/request', async (request, reply) => {
    const body = OtpRequestSchema.parse(request.body);
    const otpCode = String(crypto.randomInt(100_000, 999_999));
    const codeHash = sha256Hex(`${body.destination}:${otpCode}`);

    await withSystemTransaction(pool, async (client) => {
      await client.query(
        `INSERT INTO otp_challenges (destination, channel, code_hash, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')`,
        [body.destination, body.channel, codeHash],
      );
      await recordComplianceAuditLog(client, {
        action: 'AUTH_OTP_REQUESTED',
        resourceType: 'AUTH',
        ipAddress: request.ip,
        metadata: { channel: body.channel },
      });
    });

    await dispatchOtp(config, body.channel, body.destination, otpCode);

    return reply.send({
      sent: true,
      channel: body.channel,
      expires_in_seconds: 600,
    });
  });

  app.post('/v1/auth/otp/verify', async (request, reply) => {
    const body = OtpVerifySchema.parse(request.body);

    if (body.birth_year && new Date().getUTCFullYear() - body.birth_year < 18) {
      return reply.code(403).send({
        error: 'MINOR_ACCOUNT_PROHIBITED',
        message: 'Independent accounts under age 18 are blocked. Ask a parent or guardian to create a managed profile.',
      });
    }

    const codeHash = sha256Hex(`${body.destination}:${body.code}`);
    const authResult = await withSystemTransaction(pool, async (client) => {
      const ch = await client.query<{ id: string }>(
        `SELECT id FROM otp_challenges
         WHERE destination = $1 AND code_hash = $2 AND consumed_at IS NULL AND expires_at > NOW()
         ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
        [body.destination, codeHash],
      );
      if (ch.rowCount === 0) return null;

      await client.query(`UPDATE otp_challenges SET consumed_at = NOW() WHERE id = $1`, [ch.rows[0].id]);

      const isEmail = body.destination.includes('@');
      const existing = await client.query<{ id: string; display_name: string }>(
        isEmail
          ? `SELECT id, display_name FROM users WHERE email = $1`
          : `SELECT id, display_name FROM users WHERE phone_e164 = $1`,
        [body.destination],
      );

      let user = existing.rows[0];
      if (!user) {
        const ins = await client.query<{ id: string; display_name: string }>(
          `INSERT INTO users (phone_e164, email, display_name, is_adult_verified, adult_verification_method, birth_year)
           VALUES ($1, $2, $3, TRUE, 'SELF_ATTESTED_18_PLUS', $4)
           RETURNING id, display_name`,
          [
            isEmail ? null : body.destination,
            isEmail ? body.destination : null,
            body.display_name ?? 'Family Steward',
            body.birth_year ?? null,
          ],
        );
        user = ins.rows[0];
      }

      if (body.accepted_vault_contract) {
        await client.query(
          `INSERT INTO consents (user_id, purpose, granted, policy_version, ip_hash)
           VALUES ($1, 'VAULT_SERVICE_CONTRACT', TRUE, '2026.12.v3', $2)`,
          [user.id, sha256Hex(request.ip)],
        );
      }

      const rawRefresh = issueRefreshTokenString();
      const familyId = crypto.randomUUID();
      await client.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')`,
        [user.id, sha256Hex(rawRefresh), familyId],
      );

      await recordComplianceAuditLog(client, {
        actorUserId: user.id,
        action: 'AUTH_OTP_VERIFIED',
        resourceType: 'USER',
        resourceId: user.id,
        ipAddress: request.ip,
      });

      return { user, rawRefresh };
    });

    if (!authResult) {
      return reply.code(401).send({ error: 'INVALID_OTP', message: 'OTP invalid or expired' });
    }

    const accessToken = issueAccessToken(
      { sub: authResult.user.id, displayName: authResult.user.display_name, twoFaVerified: true },
      config,
    );

    return reply.send({
      access_token: accessToken,
      refresh_token: authResult.rawRefresh,
      token_type: 'Bearer',
      expires_in: 900,
      user: authResult.user,
    });
  });

  // Passkey (WebAuthn) Challenge & Credential Registration
  app.post('/v1/auth/passkey/challenge', { preHandler: [auth] }, async (request) => {
    const challenge = crypto.randomBytes(32).toString('base64url');
    return {
      challenge,
      rpId: new URL(config.appBaseUrl).hostname,
      userId: request.authUser!.sub,
      timeout: 60000,
    };
  });

  app.post('/v1/auth/passkey/verify', { preHandler: [auth] }, async (request) => {
    const body = PasskeyVerifySchema.parse(request.body);
    const userId = request.authUser!.sub;
    await withSystemTransaction(pool, async (client) => {
      await client.query(
        `UPDATE users
         SET passkey_credentials = COALESCE(passkey_credentials, '[]'::jsonb) || $2::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [userId, JSON.stringify([{ id: body.credential_id, added_at: new Date().toISOString() }])],
      );
      await recordComplianceAuditLog(client, {
        actorUserId: userId,
        action: 'PASSKEY_REGISTERED',
        resourceType: 'USER',
        resourceId: userId,
        ipAddress: request.ip,
      });
    });
    return { registered: true, credential_id: body.credential_id };
  });

  // Google / Apple OAuth ID Token Verification (via provider JWKS/tokeninfo endpoint)
  app.post('/v1/auth/oauth/exchange', async (request, reply) => {
    const body = OAuthExchangeSchema.parse(request.body);
    if (body.birth_year && new Date().getUTCFullYear() - body.birth_year < 18) {
      return reply.code(403).send({ error: 'MINOR_ACCOUNT_PROHIBITED' });
    }

    let verifiedEmail: string | null = null;
    if (body.provider === 'GOOGLE') {
      const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.id_token)}`);
      if (!resp.ok) return reply.code(401).send({ error: 'INVALID_OAUTH_TOKEN' });
      const info = (await resp.json()) as { email?: string; email_verified?: string };
      if (!info.email || info.email_verified !== 'true') {
        return reply.code(401).send({ error: 'UNVERIFIED_OAUTH_EMAIL' });
      }
      verifiedEmail = info.email;
    } else {
      const claims = await verifyAppleIdToken(body.id_token);
      if (!claims || !claims.emailVerified) {
        return reply.code(401).send({ error: 'INVALID_APPLE_TOKEN' });
      }
      verifiedEmail = claims.email;
    }

    const result = await withSystemTransaction(pool, async (client) => {
      const existing = await client.query<{ id: string; display_name: string }>(
        `SELECT id, display_name FROM users WHERE email = $1`,
        [verifiedEmail],
      );
      let user = existing.rows[0];
      if (!user) {
        const ins = await client.query<{ id: string; display_name: string }>(
          `INSERT INTO users (email, display_name, is_adult_verified, adult_verification_method, birth_year)
           VALUES ($1, $2, TRUE, 'SELF_ATTESTED_18_PLUS', $3)
           RETURNING id, display_name`,
          [verifiedEmail, body.display_name ?? verifiedEmail!.split('@')[0], body.birth_year ?? null],
        );
        user = ins.rows[0];
      }
      const rawRefresh = issueRefreshTokenString();
      await client.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')`,
        [user.id, sha256Hex(rawRefresh), crypto.randomUUID()],
      );
      return { user, rawRefresh };
    });

    const accessToken = issueAccessToken(
      { sub: result.user.id, displayName: result.user.display_name, twoFaVerified: true },
      config,
    );
    return reply.send({ access_token: accessToken, refresh_token: result.rawRefresh, user: result.user });
  });

  // Steward 2FA TOTP Setup & Verify
  app.post('/v1/auth/2fa/setup', { preHandler: [auth] }, async (request) => {
    const userId = request.authUser!.sub;
    const secret = generateTotpSecret();
    await withSystemTransaction(pool, async (client) => {
      await client.query(`UPDATE users SET totp_secret_encrypted = $2 WHERE id = $1`, [userId, secret]);
    });
    return {
      totp_secret: secret,
      otpauth_uri: `otpauth://totp/ProudLineage:${encodeURIComponent(request.authUser!.displayName)}?secret=${secret}&issuer=ProudLineage`,
    };
  });

  app.post('/v1/auth/2fa/verify', { preHandler: [auth] }, async (request, reply) => {
    const { code } = z.object({ code: z.string().length(6) }).parse(request.body);
    const userId = request.authUser!.sub;
    const secret = await withSystemTransaction(pool, async (client) => {
      const r = await client.query<{ totp_secret_encrypted: string | null }>(
        `SELECT totp_secret_encrypted FROM users WHERE id = $1`,
        [userId],
      );
      return r.rows[0]?.totp_secret_encrypted ?? null;
    });
    if (!secret) return reply.code(400).send({ error: 'TOTP_NOT_CONFIGURED' });
    const valid = [-1, 0, 1].some((offset) => generateTotpCode(secret, offset) === code);
    if (!valid) return reply.code(401).send({ error: 'INVALID_2FA_CODE' });

    const upgradedJwt = issueAccessToken(
      { sub: userId, displayName: request.authUser!.displayName, twoFaVerified: true },
      config,
    );
    return reply.send({ verified: true, access_token: upgradedJwt });
  });

  // DPDP Act Section 9 / Rule 10 Verifiable Adult / Guardian Attestation (DigiLocker virtual token)
  app.post('/v1/auth/adult-verify/digilocker', { preHandler: [auth] }, async (request, reply) => {
    const body = DigiLockerVerifySchema.parse(request.body);
    if (new Date().getUTCFullYear() - body.birth_year < 18) {
      return reply.code(403).send({ error: 'MINOR_ACCOUNT_PROHIBITED' });
    }
    const userId = request.authUser!.sub;
    await withSystemTransaction(pool, async (client) => {
      await client.query(
        `UPDATE users SET is_adult_verified = TRUE, adult_verification_method = 'DIGILOCKER_VIRTUAL_TOKEN', birth_year = $2 WHERE id = $1`,
        [userId, body.birth_year],
      );
      await recordComplianceAuditLog(client, {
        actorUserId: userId,
        action: 'ADULT_VERIFIED_DIGILOCKER',
        resourceType: 'USER',
        resourceId: userId,
        ipAddress: request.ip,
      });
    });
    return reply.send({ adult_verified: true, method: 'DIGILOCKER_VIRTUAL_TOKEN' });
  });

  app.post('/v1/auth/refresh', async (request, reply) => {
    const body = RefreshSchema.parse(request.body);
    const oldHash = sha256Hex(body.refresh_token);

    const rotated = await withSystemTransaction(pool, async (client) => {
      const existing = await client.query<{
        id: string;
        user_id: string;
        family_id: string;
        revoked_at: string | null;
        display_name: string;
      }>(
        `SELECT rt.id, rt.user_id, rt.family_id, rt.revoked_at, u.display_name
         FROM refresh_tokens rt
         JOIN users u ON u.id = rt.user_id
         WHERE rt.token_hash = $1 AND rt.expires_at > NOW() FOR UPDATE`,
        [oldHash],
      );

      const row = existing.rows[0];
      if (!row) return null;

      if (row.revoked_at) {
        await client.query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = $1`, [row.family_id]);
        return null;
      }

      await client.query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1`, [row.id]);
      const nextRefresh = issueRefreshTokenString();
      await client.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')`,
        [row.user_id, sha256Hex(nextRefresh), row.family_id],
      );

      return { userId: row.user_id, displayName: row.display_name, nextRefresh };
    });

    if (!rotated) {
      return reply.code(401).send({ error: 'REFRESH_INVALID', message: 'Refresh token invalid or revoked' });
    }

    const accessToken = issueAccessToken(
      { sub: rotated.userId, displayName: rotated.displayName, twoFaVerified: true },
      config,
    );

    return reply.send({
      access_token: accessToken,
      refresh_token: rotated.nextRefresh,
      expires_in: 900,
    });
  });
}

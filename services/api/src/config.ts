export interface AppConfig {
  port: number;
  nodeEnv: string;
  databaseUrl: string;
  pgSsl: boolean;
  redisUrl: string;
  appBaseUrl: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  kmsMasterKeyHex: string;
  whatsappApiUrl: string;
  whatsappPhoneNumberId: string;
  whatsappAccessToken: string;
  smsWebhookUrl: string;
  emailApiUrl: string;
  emailApiKey: string;
  r2Endpoint: string;
  r2AccessKeyId: string;
  r2SecretAccessKey: string;
  r2BucketName: string;
  aiWorkerUrl: string;
  aiWorkerSharedSecret: string;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  razorpayWebhookSecret: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  certInNtpServer: string;
}

const DEFAULT_DEV_ACCESS = 'dev-only-access-secret-replace-in-production';
const DEFAULT_DEV_REFRESH = 'dev-only-refresh-secret-replace-in-production';
const DEFAULT_DEV_KMS = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const cfg: AppConfig = {
    port: Number(env.PORT ?? 4000),
    nodeEnv: env.NODE_ENV ?? 'development',
    databaseUrl: env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/proudlineage',
    pgSsl: env.PG_SSL === 'true' || (env.DATABASE_URL ?? '').includes('supabase'),
    redisUrl: env.REDIS_URL ?? '',
    appBaseUrl: env.APP_BASE_URL ?? 'http://localhost:3000',
    jwtAccessSecret: env.JWT_ACCESS_SECRET ?? DEFAULT_DEV_ACCESS,
    jwtRefreshSecret: env.JWT_REFRESH_SECRET ?? DEFAULT_DEV_REFRESH,
    kmsMasterKeyHex: env.KMS_MASTER_KEY_HEX ?? DEFAULT_DEV_KMS,
    whatsappApiUrl: env.WHATSAPP_API_URL ?? 'https://graph.facebook.com/v21.0',
    whatsappPhoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID ?? '',
    whatsappAccessToken: env.WHATSAPP_ACCESS_TOKEN ?? '',
    smsWebhookUrl: env.SMS_WEBHOOK_URL ?? '',
    emailApiUrl: env.EMAIL_API_URL ?? '',
    emailApiKey: env.EMAIL_API_KEY ?? '',
    r2Endpoint: env.R2_ENDPOINT ?? '',
    r2AccessKeyId: env.R2_ACCESS_KEY_ID ?? '',
    r2SecretAccessKey: env.R2_SECRET_ACCESS_KEY ?? '',
    r2BucketName: env.R2_BUCKET_NAME ?? 'proudlineage-media',
    aiWorkerUrl: env.AI_WORKER_URL ?? 'http://localhost:8001',
    aiWorkerSharedSecret: env.AI_WORKER_SHARED_SECRET ?? 'dev-worker-secret',
    razorpayKeyId: env.RAZORPAY_KEY_ID ?? '',
    razorpayKeySecret: env.RAZORPAY_KEY_SECRET ?? '',
    razorpayWebhookSecret: env.RAZORPAY_WEBHOOK_SECRET ?? '',
    stripeSecretKey: env.STRIPE_SECRET_KEY ?? '',
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET ?? '',
    certInNtpServer: env.CERTIN_NTP_SERVER ?? 'time.nplindia.org',
  };

  if (cfg.nodeEnv === 'production') {
    assertProductionConfig(cfg);
  }
  return cfg;
}

export function assertProductionConfig(cfg: AppConfig): void {
  const failures: string[] = [];
  if (!cfg.databaseUrl || cfg.databaseUrl.includes('postgres:postgres@localhost')) {
    failures.push('DATABASE_URL must point to production PostgreSQL');
  }
  if (cfg.jwtAccessSecret === DEFAULT_DEV_ACCESS || cfg.jwtAccessSecret.length < 32) {
    failures.push('JWT_ACCESS_SECRET must be set (>=32 chars)');
  }
  if (cfg.jwtRefreshSecret === DEFAULT_DEV_REFRESH || cfg.jwtRefreshSecret.length < 32) {
    failures.push('JWT_REFRESH_SECRET must be set (>=32 chars)');
  }
  if (cfg.kmsMasterKeyHex === DEFAULT_DEV_KMS || !/^[0-9a-fA-F]{64}$/.test(cfg.kmsMasterKeyHex)) {
    failures.push('KMS_MASTER_KEY_HEX must be a unique 64-hex-char (256-bit) key');
  }
  if (cfg.aiWorkerSharedSecret === 'dev-worker-secret') {
    failures.push('AI_WORKER_SHARED_SECRET must not use the dev default');
  }
  if (failures.length > 0) {
    throw new Error(`Production configuration validation failed:\n - ${failures.join('\n - ')}`);
  }
}

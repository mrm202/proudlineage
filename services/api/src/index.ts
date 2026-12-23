import { Redis } from 'ioredis';
import { loadConfig } from './config.js';
import { createDbPool } from './db.js';
import { startOutboxRuntime } from './outboxWorker.js';
import { buildServer } from './server.js';

async function main() {
  const config = loadConfig();
  const pool = createDbPool(config.databaseUrl, config.pgSsl);

  const redisClient = config.redisUrl
    ? new Redis(config.redisUrl, {
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
      })
    : null;
  if (redisClient) {
    redisClient.on('error', (err) => {
      console.warn('[redis] connection warning:', err.message);
    });
  }

  const app = buildServer(pool, config, redisClient);
  const outbox = startOutboxRuntime(pool, config, redisClient);

  const shutdown = async () => {
    await outbox.stop();
    await app.close();
    if (redisClient) await redisClient.quit();
    await pool.end();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ port: config.port, host: process.env.API_HOST ?? '0.0.0.0' });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

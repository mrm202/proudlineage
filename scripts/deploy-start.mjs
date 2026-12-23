import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiPort = process.env.API_INTERNAL_PORT ?? '4100';
const webPort = process.env.PORT ?? '3000';
const baseEnv = { ...process.env, NODE_ENV: process.env.NODE_ENV ?? 'production' };

function log(message) {
  // eslint-disable-next-line no-console
  console.log(`[deploy-start] ${message}`);
}

// 1. Apply database migrations before accepting traffic.
log('applying database migrations...');
const migrate = spawnSync(process.execPath, ['db/scripts/migrate.mjs'], { cwd: root, env: baseEnv, stdio: 'inherit' });
if (migrate.status !== 0) {
  console.error('[deploy-start] database migrations failed; aborting startup.');
  process.exit(1);
}

// 2. Optionally seed the demo family vault (idempotent SQL).
if (process.env.SEED_DEMO_DATA === 'true') {
  log('seeding demo vault...');
  const seed = spawnSync(process.execPath, ['db/scripts/seed.mjs'], { cwd: root, env: baseEnv, stdio: 'inherit' });
  if (seed.status !== 0) console.warn('[deploy-start] demo seed failed; continuing without demo data.');
}

const children = [];
let shuttingDown = false;

function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill('SIGTERM');
  }
  const timer = setTimeout(() => {
    for (const child of children) {
      if (child.exitCode === null) child.kill('SIGKILL');
    }
    process.exit(code);
  }, 8000);
  timer.unref();
  Promise.all(
    children.map((child) => (child.exitCode !== null ? Promise.resolve() : new Promise((resolve) => child.once('exit', resolve)))),
  ).then(() => process.exit(code));
}

process.on('SIGTERM', () => shutdown(0));
process.on('SIGINT', () => shutdown(0));

function launch(name, args, extraEnv, cwd = root) {
  const child = spawn(process.execPath, args, { cwd, env: { ...baseEnv, ...extraEnv }, stdio: 'inherit' });
  child.on('exit', (code, signal) => {
    console.error(`[deploy-start] ${name} exited (code=${code}, signal=${signal}); shutting down container.`);
    shutdown(code ?? 1);
  });
  children.push(child);
  return child;
}

// 3. Embedded TypeScript API on loopback only (never exposed publicly).
log(`starting embedded API on 127.0.0.1:${apiPort}`);
launch('api', ['services/api/dist/index.js'], { PORT: apiPort, API_HOST: '127.0.0.1' });

// 4. Next.js public server on the Railway-provided PORT.
const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
log(`starting Next.js on 0.0.0.0:${webPort}`);
launch('web', [nextBin, 'start', '-p', webPort, '-H', '0.0.0.0'], {}, path.join(root, 'apps/web'));

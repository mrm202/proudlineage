import type { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// In the single-service deployment the Fastify API runs inside the same
// container on a loopback port. In local `next dev` it defaults to 4000.
const API_INTERNAL_URL =
  process.env.API_INTERNAL_URL ??
  (process.env.NODE_ENV === 'production' ? 'http://127.0.0.1:4100' : 'http://127.0.0.1:4000');

const HOP_BY_HOP_HEADERS = [
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding',
];

const MAX_BODY_BYTES = 25 * 1024 * 1024;

async function proxy(request: NextRequest, context: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await context.params;
  if (!['GET', 'HEAD'].includes(request.method)) {
    const declared = Number(request.headers.get('content-length') ?? 0);
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      return Response.json({ error: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds 25 MB limit.' }, { status: 413 });
    }
  }
  const target = new URL(`/v1/${path.map((segment) => encodeURIComponent(segment)).join('/')}`, API_INTERNAL_URL);
  target.search = request.nextUrl.search;

  const headers = new Headers(request.headers);
  for (const name of HOP_BY_HOP_HEADERS) headers.delete(name);
  const forwardedFor = request.headers.get('x-forwarded-for');
  headers.set('x-forwarded-for', forwardedFor ?? '127.0.0.1');
  headers.set('x-forwarded-proto', request.nextUrl.protocol.replace(':', ''));

  const init: RequestInit = { method: request.method, headers, redirect: 'manual', cache: 'no-store' };
  if (!['GET', 'HEAD'].includes(request.method)) {
    const body = await request.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) {
      return Response.json({ error: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds 25 MB limit.' }, { status: 413 });
    }
    init.body = body;
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch {
    return Response.json({ error: 'API_UNAVAILABLE', message: 'Backend API is starting up or unavailable.' }, { status: 502 });
  }

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.delete('transfer-encoding');
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
export const HEAD = proxy;

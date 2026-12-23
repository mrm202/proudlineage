// Same-origin by default: /v1/* is served by the Next.js route handler in
// app/v1/[...path]/route.ts, which proxies to the embedded TypeScript API.
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('pl_access_token');
}

export function setStoredAuth(accessToken: string, refreshToken: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('pl_access_token', accessToken);
  window.localStorage.setItem('pl_refresh_token', refreshToken);
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.method && ['POST', 'PATCH', 'PUT', 'DELETE'].includes(init.method.toUpperCase())) {
    if (!headers.has('Idempotency-Key') && typeof crypto !== 'undefined') {
      headers.set('Idempotency-Key', crypto.randomUUID());
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message ?? err.error ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

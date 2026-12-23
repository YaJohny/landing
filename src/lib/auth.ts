import { env } from 'cloudflare:workers';
import type { AstroCookies } from 'astro';

const COOKIE = '__Host-admin';
const COOKIE_OPTIONS = { path: '/', httpOnly: true, secure: true, sameSite: 'lax' } as const;
const SESSION_MS = 14 * 24 * 60 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
export const MIN_PASSWORD_LENGTH = 12;

const encoder = new TextEncoder();
const hex = (buf: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

/** Login stays disabled until a long enough ADMIN_PASSWORD secret is set. */
export const passwordConfigured = () =>
  typeof env.ADMIN_PASSWORD === 'string' && env.ADMIN_PASSWORD.length >= MIN_PASSWORD_LENGTH;

async function passwordMatches(given: string): Promise<boolean> {
  // Hashing first gives equal lengths, so the comparison leaks neither content nor length.
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(given)),
    crypto.subtle.digest('SHA-256', encoder.encode(env.ADMIN_PASSWORD)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

/** Keyed with the password, so changing ADMIN_PASSWORD signs out every session. */
async function hashToken(token: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(env.ADMIN_PASSWORD),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return hex(await crypto.subtle.sign('HMAC', key, encoder.encode(token)));
}

/** One IPv6 customer controls a whole /64, so attempts are counted per /64. */
function clientKey(request: Request): string {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  if (!ip.includes(':')) return ip;
  const [head = '', tail] = ip.split('::');
  const left = head.split(':').filter(Boolean);
  const right = tail?.split(':').filter(Boolean) ?? [];
  const groups = [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return groups.slice(0, 4).join(':') + '::/64';
}

export type LoginResult = 'ok' | 'wrong' | 'limited' | 'unconfigured';

export async function login(
  request: Request,
  cookies: AstroCookies,
  password: string,
): Promise<LoginResult> {
  if (!passwordConfigured()) return 'unconfigured';

  const ip = clientKey(request);
  const now = Date.now();
  // Record first, then count: parallel guesses cannot slip under the limit.
  const [, , counted] = await env.DB.batch<{ n: number }>([
    env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(now - WINDOW_MS),
    env.DB.prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)').bind(ip, now),
    env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ?').bind(ip),
  ]);
  if ((counted?.results[0]?.n ?? Infinity) > MAX_ATTEMPTS) return 'limited';
  if (!(await passwordMatches(password))) return 'wrong';

  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const expires = now + SESSION_MS;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('INSERT INTO sessions (token_hash, expires_at) VALUES (?, ?)').bind(
      await hashToken(token),
      expires,
    ),
  ]);
  cookies.set(COOKIE, token, { ...COOKIE_OPTIONS, expires: new Date(expires) });
  return 'ok';
}

export async function isLoggedIn(cookies: AstroCookies): Promise<boolean> {
  const token = cookies.get(COOKIE)?.value;
  if (!token || !passwordConfigured()) return false;
  const row = await env.DB.prepare(
    'SELECT 1 FROM sessions WHERE token_hash = ? AND expires_at > ?',
  )
    .bind(await hashToken(token), Date.now())
    .first();
  return row !== null;
}

export async function logout(cookies: AstroCookies): Promise<void> {
  const token = cookies.get(COOKIE)?.value;
  if (token) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?')
      .bind(await hashToken(token))
      .run();
  }
  cookies.delete(COOKIE, COOKIE_OPTIONS);
}

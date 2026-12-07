import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHash } from 'crypto';
import { promisify } from 'util';
import { one, exec } from './db';

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const N = 16384;
export const SESSION_COOKIE = 'tai_session';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export async function hashPassword(pw: string) {
  const salt = randomBytes(16); const key = await scrypt(pw, salt, 64, { N, r: 8, p: 1 });
  return `scrypt$${N}$${salt.toString('base64')}$${key.toString('base64')}`;
}
export async function verifyPassword(pw: string, stored: string | undefined) {
  // Always do the work (even for unknown users) so response time does not reveal whether an email exists.
  const [, n, s, k] = (stored ?? 'scrypt$16384$AAAAAAAAAAAAAAAAAAAAAA==$' + 'A'.repeat(86) + '==').split('$');
  const expected = Buffer.from(k, 'base64'); const key = await scrypt(pw, Buffer.from(s, 'base64'), expected.length || 64, { N: Number(n), r: 8, p: 1 });
  return !!stored && expected.length === key.length && timingSafeEqual(expected, key);
}

export async function createSession(userId: string, remember: boolean) {
  const token = randomBytes(32).toString('base64url'); const ttl = remember ? 30 * 864e5 : 12 * 36e5;
  await exec('INSERT INTO sessions (id, user_id, expires_at) VALUES (?,?,?)', [sha(token), userId, new Date(Date.now() + ttl)]);
  if (Math.random() < 0.05) await exec('DELETE FROM sessions WHERE expires_at < ?', [new Date()]);
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', ...(remember ? { maxAge: ttl / 1000 } : {}) });
}
export async function destroySession() {
  const store = await cookies(); const t = store.get(SESSION_COOKIE)?.value;
  if (t) await exec('DELETE FROM sessions WHERE id = ?', [sha(t)]);
  store.delete(SESSION_COOKIE);
}
export async function destroyUserSessions(userId: string) { await exec('DELETE FROM sessions WHERE user_id = ?', [userId]); }

export type SessionUser = { id: string; email: string; emailVerified: boolean };
/** Resolves the signed-in user for this request (memoised per request). Blocked users and expired sessions resolve to null. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  try {
    const t = (await cookies()).get(SESSION_COOKIE)?.value; if (!t) return null;
    const r = await one<{ id: string; email: string; email_verified_at: string | null }>(
      'SELECT u.id, u.email, u.email_verified_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ? AND u.is_blocked = 0', [sha(t), new Date()]);
    return r ? { id: r.id, email: r.email, emailVerified: !!r.email_verified_at } : null;
  } catch { return null; }   // database unreachable => treated as signed out
});

/** One-time email links (verify / reset). Only the SHA-256 is stored. */
export async function createAuthToken(userId: string, type: 'verify' | 'reset', hours: number) {
  const raw = randomBytes(32).toString('base64url');
  await exec("UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND type = ? AND used_at IS NULL", [new Date(), userId, type]);   // invalidate older links
  await exec('INSERT INTO auth_tokens (id, user_id, type, expires_at) VALUES (?,?,?,?)', [sha(raw), userId, type, new Date(Date.now() + hours * 36e5)]);
  return raw;
}
export async function consumeAuthToken(raw: string, type: 'verify' | 'reset'): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(raw)) return null;
  const r = await exec('UPDATE auth_tokens SET used_at = ? WHERE id = ? AND type = ? AND used_at IS NULL AND expires_at > ?', [new Date(), sha(raw), type, new Date()]);
  if (!r.affectedRows) return null;
  return (await one<{ user_id: string }>('SELECT user_id FROM auth_tokens WHERE id = ?', [sha(raw)]))?.user_id ?? null;
}

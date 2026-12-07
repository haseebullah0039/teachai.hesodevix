import 'server-only';
import { headers } from 'next/headers';
import { exec, one } from './db';

export async function clientIp() {
  const h = await headers();
  return (h.get('x-forwarded-for')?.split(',')[0] ?? h.get('x-real-ip') ?? 'local').trim();
}
/** DB-backed fixed-window limiter. If the limiter itself errors (e.g. rate_limits table missing) it logs and lets the request through:
 *  the real operation needs the same database and will report its own, clearer error — a broken limiter must never look like "too many attempts". */
export async function allow(bucket: string, max: number, windowSec: number, extraKey = '') {
  try {
    const key = `${bucket}:${await clientIp()}${extraKey ? ':' + extraKey : ''}`.slice(0, 160); const w = Math.floor(Date.now() / 1000 / windowSec) * windowSec;
    await exec('INSERT INTO rate_limits (k, window_start, hits) VALUES (?,?,1) ON DUPLICATE KEY UPDATE hits = hits + 1', [key, w]);
    const r = await one<{ hits: number }>('SELECT hits FROM rate_limits WHERE k = ? AND window_start = ?', [key, w]);
    if (Math.random() < 0.02) await exec('DELETE FROM rate_limits WHERE window_start < ?', [Math.floor(Date.now() / 1000) - 86400]);
    return (r?.hits ?? 1) <= max;
  } catch (e) { console.error('rate-limit check failed (allowing request):', (e as Error).message); return true; }
}

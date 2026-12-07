import { NextResponse } from 'next/server';
import { z } from 'zod';
import { one } from '@/lib/db';
import { allow } from '@/lib/ratelimit';
import { verifyPassword, createSession } from '@/lib/auth';

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(200), remember: z.boolean().optional() });
export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  const { email, password, remember } = p.data;
  if (!(await allow('login', 10, 600, email))) return NextResponse.json({ error: 'Too many attempts. Try again in a few minutes.' }, { status: 429 });
  const u = await one<{ id: string; password_hash: string; email_verified_at: string | null; is_blocked: boolean }>('SELECT id, password_hash, email_verified_at, is_blocked FROM users WHERE email = ?', [email]);
  const ok = await verifyPassword(password, u?.password_hash);
  if (!u || !ok) return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  if (u.is_blocked) return NextResponse.json({ error: 'This account is not active. Please contact support.' }, { status: 403 });
  if (!u.email_verified_at) return NextResponse.json({ error: 'Please verify your email first — check your inbox for the link.', unverified: true }, { status: 403 });
  await createSession(u.id, !!remember);
  const admin = await one('SELECT 1 FROM admin_users WHERE user_id = ?', [u.id]);
  return NextResponse.json({ ok: true, isAdmin: !!admin });
}

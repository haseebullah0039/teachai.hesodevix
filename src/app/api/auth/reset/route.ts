import { NextResponse } from 'next/server';
import { z } from 'zod';
import { exec } from '@/lib/db';
import { passwordField } from '@/lib/validation';
import { consumeAuthToken, hashPassword, destroyUserSessions } from '@/lib/auth';
import { allow } from '@/lib/ratelimit';

export async function POST(req: Request) {
  if (!(await allow('reset', 10, 3600))) return NextResponse.json({ error: 'Too many attempts.' }, { status: 429 });
  const p = z.object({ token: z.string(), password: passwordField }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 422 });
  const uid = await consumeAuthToken(p.data.token, 'reset');
  if (!uid) return NextResponse.json({ error: 'This reset link is invalid or has expired. Request a new one.' }, { status: 400 });
  await exec('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(p.data.password), uid]);
  await destroyUserSessions(uid);   // sign out everywhere after a password change
  return NextResponse.json({ ok: true });
}

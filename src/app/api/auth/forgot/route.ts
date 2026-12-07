import { NextResponse } from 'next/server';
import { z } from 'zod';
import { one } from '@/lib/db';
import { allow } from '@/lib/ratelimit';
import { createAuthToken } from '@/lib/auth';
import { sendMail, siteUrl } from '@/lib/mail';

export async function POST(req: Request) {
  const p = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: true });
  if (!(await allow('forgot', 3, 3600, p.data.email))) return NextResponse.json({ ok: true });
  const u = await one<{ id: string }>('SELECT id FROM users WHERE email = ? AND is_blocked = 0', [p.data.email]);
  let devLink: string | undefined;
  if (u) { try { devLink = (await sendMail(p.data.email, 'Reset your password', 'We received a request to reset your password. This link works once and expires in 1 hour.', `${siteUrl()}/auth/reset?token=${await createAuthToken(u.id, 'reset', 1)}`)).devLink; } catch (e) { console.error('mail', e); } }
  return NextResponse.json({ ok: true, devLink });
}

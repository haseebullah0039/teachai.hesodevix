import { NextResponse } from 'next/server';
import { z } from 'zod';
import { one } from '@/lib/db';
import { allow } from '@/lib/ratelimit';
import { createAuthToken } from '@/lib/auth';
import { sendMail, siteUrl } from '@/lib/mail';

/** Always answers the same way so it can't be used to discover which emails have accounts. */
export async function POST(req: Request) {
  const p = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ ok: true });
  if (!(await allow('resend', 3, 3600, p.data.email))) return NextResponse.json({ ok: true });
  const u = await one<{ id: string; email_verified_at: string | null }>('SELECT id, email_verified_at FROM users WHERE email = ?', [p.data.email]);
  let devLink: string | undefined;
  if (u && !u.email_verified_at) { try { devLink = (await sendMail(p.data.email, 'Verify your TeachAI × HesoDevixStudio account', 'Please verify your email address to activate your account.', `${siteUrl()}/auth/verify?token=${await createAuthToken(u.id, 'verify', 24)}`)).devLink; } catch (e) { console.error('mail', e); } }
  return NextResponse.json({ ok: true, devLink });
}

import { NextResponse } from 'next/server';
import { randomInt } from 'crypto';
import { signupSchema, fieldErrors } from '@/lib/validation';
import { allow } from '@/lib/ratelimit';
import { tx, one, uuid, isDup } from '@/lib/db';
import { getCampaign } from '@/lib/portal';
import { hashPassword, createAuthToken } from '@/lib/auth';
import { sendMail, siteUrl } from '@/lib/mail';

const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const code = () => 'STU-' + Array.from({ length: 8 }, () => A[randomInt(A.length)]).join('');

export async function POST(req: Request) {
  if (!(await allow('signup', 8, 3600))) return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  const parsed = signupSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data;
  if (v.website) return NextResponse.json({ ok: true });                                   // honeypot
  if (!(await getCampaign()).registration_open) return NextResponse.json({ error: 'Account creation is currently closed.' }, { status: 403 });
  if (!(await one('SELECT id FROM institutes WHERE id = ? AND is_active = 1', [v.instituteId]))) return NextResponse.json({ errors: { instituteId: 'Select a valid institute' } }, { status: 422 });
  if (await one('SELECT id FROM users WHERE email = ?', [v.email])) return NextResponse.json({ errors: { email: 'An account with this email already exists. Sign in or reset your password.' } }, { status: 409 });

  const id = uuid(); const hash = await hashPassword(v.password); let studentCode = '';
  try {
    await tx(async (q) => {
      await q.exec('INSERT INTO users (id, email, password_hash) VALUES (?,?,?)', [id, v.email, hash]);
      await q.exec('INSERT INTO profiles (id, full_name, email, hosting_email, whatsapp, institute_id) VALUES (?,?,?,?,?,?)', [id, v.fullName, v.email, v.hostingEmail, v.whatsapp, v.instituteId]);
      for (let i = 0; i < 8; i++) { studentCode = code(); try { await q.exec('INSERT INTO student_accounts (user_id, student_code) VALUES (?,?)', [id, studentCode]); break; } catch (e) { if (!isDup(e) || i === 7) throw e; } }
      await q.exec('INSERT INTO hosting_offers (id, user_id) VALUES (?,?)', [uuid(), id]);
      await q.exec("INSERT INTO notifications (id, audience, title, body, link) VALUES (?,'admin','New student account',?,'/admin/accounts')", [uuid(), `${v.fullName} (${studentCode}) registered.`]);
      await q.exec("INSERT INTO notifications (id, audience, user_id, title, body, link) VALUES (?,'student',?,'Account created','Welcome! Please verify your email to unlock the hosting offer.','/dashboard')", [uuid(), id]);
    });
  } catch (e) {
    if (isDup(e)) return NextResponse.json({ errors: { email: 'An account with this email already exists.' } }, { status: 409 });
    console.error('signup', e); return NextResponse.json({ error: 'Could not create account. Please try again.' }, { status: 500 });
  }
  const link = `${siteUrl()}/auth/verify?token=${await createAuthToken(id, 'verify', 24)}`;
  try { const m = await sendMail(v.email, 'Verify your TeachAI × HesoDevixStudio account', `Hi ${v.fullName}, please verify your email address to activate your student account.`, link); return NextResponse.json({ ok: true, devLink: m.devLink }); }
  catch (e) { console.error('mail', e); return NextResponse.json({ ok: true, mailFailed: true }); }   // account exists; user can use "resend"
}

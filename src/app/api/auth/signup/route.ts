import { NextResponse } from 'next/server';
import { randomInt } from 'crypto';
import { signupSchema, fieldErrors } from '@/lib/validation';
import { allow } from '@/lib/ratelimit';
import { tx, one, exec, uuid, isDup } from '@/lib/db';
import { getCampaign } from '@/lib/portal';
import { hashPassword, createAuthToken } from '@/lib/auth';
import { sendMail, siteUrl } from '@/lib/mail';
import { migrate } from '@/lib/migrate';

const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const code = () => 'STU-' + Array.from({ length: 8 }, () => A[randomInt(A.length)]).join('');

async function handle(req: Request) {
  const parsed = signupSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data;
  if (v.website) return NextResponse.json({ ok: true });                                   // honeypot
  // Rate limits apply only to well-formed attempts (typos don't count). Generous per network, because a whole classroom/institute shares one public IP.
  if (!(await allow('signup', 60, 3600))) return NextResponse.json({ error: 'Too many sign-ups from your network right now. Please wait a few minutes and try again.' }, { status: 429 });
  if (!(await allow('signup-email', 6, 3600, v.email))) return NextResponse.json({ error: 'Too many attempts for this email. Please wait an hour or sign in / reset your password.' }, { status: 429 });
  let open = true; try { open = !!(await getCampaign()).registration_open; } catch (e) { console.error('signup: campaign_settings unreadable', e); }
  if (!open) return NextResponse.json({ error: 'Account creation is currently closed.' }, { status: 403 });
  if (!(await one('SELECT id FROM institutes WHERE id = ? AND is_active = 1', [v.instituteId]))) return NextResponse.json({ errors: { instituteId: 'Select a valid institute' } }, { status: 422 });
  if (await one('SELECT id FROM users WHERE email = ?', [v.email])) return NextResponse.json({ errors: { email: 'An account with this email already exists. Sign in or reset your password.' } }, { status: 409 });

  const id = uuid(); const hash = await hashPassword(v.password); let studentCode = '';
  const create = () => tx(async (q) => {
      await q.exec('INSERT INTO users (id, email, password_hash) VALUES (?,?,?)', [id, v.email, hash]);
      await q.exec('INSERT INTO profiles (id, full_name, email, hosting_email, whatsapp, institute_id) VALUES (?,?,?,?,?,?)', [id, v.fullName, v.email, v.hostingEmail, v.whatsapp, v.instituteId]);
      for (let i = 0; i < 8; i++) { studentCode = code(); try { await q.exec('INSERT INTO student_accounts (user_id, student_code) VALUES (?,?)', [id, studentCode]); break; } catch (e) { if (!isDup(e) || i === 7) throw e; } }
      await q.exec('INSERT INTO hosting_offers (id, user_id) VALUES (?,?)', [uuid(), id]);
  });
  try {
    try { await create(); } catch (e: any) { if (e?.code === 'ER_BAD_FIELD_ERROR' && (await migrate()).length) await create(); else throw e; }   // old database: repair it, then retry once
  } catch (e: any) {
    if (isDup(e)) return NextResponse.json({ errors: { email: 'An account with this email already exists.' } }, { status: 409 });
    console.error('signup failed:', e?.code, e?.sqlMessage ?? e?.message);
    if (e?.code === 'ER_BAD_FIELD_ERROR' || e?.code === 'ER_NO_SUCH_TABLE') return NextResponse.json({ error: 'Account creation is temporarily unavailable while the site is being updated. Please try again later or contact contact@hesodevixstudio.com.' }, { status: 503 });
    if (e?.code === 'ER_CON_COUNT_ERROR' || e?.code === 'ER_USER_LIMIT_REACHED' || e?.code === 'ECONNREFUSED' || e?.code === 'PROTOCOL_CONNECTION_LOST') return NextResponse.json({ error: 'The service is busy. Please try again in a minute.' }, { status: 503 });
    return NextResponse.json({ error: 'We could not create your account. Please try again, or contact contact@hesodevixstudio.com if it keeps happening.' }, { status: 500 });
  }
  // Best-effort notifications: never let these break a successful sign-up.
  try {
    await exec("INSERT INTO notifications (id, audience, title, body, link) VALUES (?,'admin','New student account',?,'/admin/accounts')", [uuid(), `${v.fullName} (${studentCode}) created an account.`]);
    await exec("INSERT INTO notifications (id, audience, user_id, title, body, link) VALUES (?,'student',?,'Account created','Welcome! Please verify your email to unlock the hosting offer.','/dashboard')", [uuid(), id]);
  } catch (e) { console.error('signup notifications', e); }
  try {
    const link = `${siteUrl()}/auth/verify?token=${await createAuthToken(id, 'verify', 24)}`;
    const m = await sendMail(v.email, 'Verify your TeachAI × HesoDevixStudio account', `Hi ${v.fullName}, please verify your email address to activate your student account.`, link); return NextResponse.json({ ok: true, devLink: m.devLink });
  } catch (e) { console.error('mail', e); return NextResponse.json({ ok: true, mailFailed: true }); }   // account exists; user can use "resend"
}

export async function POST(req: Request) {
  try { return await handle(req); }
  catch (e: any) {
    console.error('signup unexpected:', e?.code, e?.message);
    return NextResponse.json({ error: 'We could not create your account right now. Please try again in a few minutes, or contact contact@hesodevixstudio.com.' }, { status: e?.code === 'ECONNREFUSED' || e?.code === 'ER_ACCESS_DENIED_ERROR' ? 503 : 500 });
  }
}

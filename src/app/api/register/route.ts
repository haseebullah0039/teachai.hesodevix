import { NextResponse } from 'next/server';
import { randomInt } from 'crypto';
import { registerSchema, fieldErrors } from '@/lib/validation';
import { allow } from '@/lib/ratelimit';
import { getSettings } from '@/lib/settings';
import { tx, uuid, isDup } from '@/lib/db';

const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const regCode = () => 'TAI-' + Array.from({ length: 8 }, () => A[randomInt(A.length)]).join('');

/** Public SEMINAR enrollment (separate from student accounts). */
export async function POST(req: Request) {
  if (!(await allow('register', 5, 600))) return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  const parsed = registerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data; if (v.website) return NextResponse.json({ ok: true });
  if (!(await getSettings()).registration_open) return NextResponse.json({ error: 'Registration is currently closed.' }, { status: 403 });
  const code = regCode();
  try {
    await tx(async (q) => {
      const sid = uuid();
      await q.exec('INSERT INTO students (id, full_name, email, whatsapp) VALUES (?,?,?,?)', [sid, v.fullName, v.email, v.whatsapp]);
      await q.exec('INSERT INTO registrations (id, reg_code, student_id, hosting_email, confirmed_same_email, privacy_consent) VALUES (?,?,?,?,1,1)', [uuid(), code, sid, v.hostingEmail]);
    });
  } catch (e: any) {
    if (isDup(e)) { const m = String(e.message); const field = /whatsapp|wa_uq/.test(m) ? 'whatsapp' : /hosting/.test(m) ? 'hostingEmail' : 'email';
      return NextResponse.json({ errors: { [field]: field === 'hostingEmail' ? 'This hosting purchase email is already linked to another registration.' : `This ${field === 'email' ? 'email address' : 'WhatsApp number'} is already registered.` } }, { status: 409 }); }
    console.error('register', e); return NextResponse.json({ error: 'Could not save registration.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, registration: { regCode: code, fullName: v.fullName, email: v.email, hostingEmail: v.hostingEmail } });
}

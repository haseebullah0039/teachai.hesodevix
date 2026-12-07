import { NextResponse } from 'next/server';
import { z } from 'zod';
import { studentForApi } from '@/lib/portal';
import { emailField, nameField, phoneField } from '@/lib/validation';
import { exec, one } from '@/lib/db';

/** Students may edit name, WhatsApp and the hosting purchase email (until they submit). Email, institute, status and student ID are admin controlled. */
export async function POST(req: Request) {
  const r = await studentForApi(); if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  const p = z.object({ fullName: nameField, whatsapp: phoneField, hostingEmail: emailField }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 422 });
  const cur = r.ctx.profile.hosting_email || r.ctx.profile.email; let he = cur;
  if (p.data.hostingEmail !== cur) {
    if (await one('SELECT id FROM purchase_submissions WHERE user_id = ? AND superseded = 0', [r.ctx.user.id])) return NextResponse.json({ error: 'Your hosting purchase email is locked after you submit your purchase. Contact support to change it.' }, { status: 409 });
    he = p.data.hostingEmail;
  }
  await exec('UPDATE profiles SET full_name=?, whatsapp=?, hosting_email=?, updated_at=? WHERE id=?', [p.data.fullName, p.data.whatsapp, he, new Date(), r.ctx.user.id]);
  return NextResponse.json({ ok: true });
}

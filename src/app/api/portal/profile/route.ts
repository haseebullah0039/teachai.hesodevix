import { NextResponse } from 'next/server';
import { z } from 'zod';
import { studentForApi } from '@/lib/portal';
import { nameField, phoneField } from '@/lib/validation';
import { exec } from '@/lib/db';

/** Students may edit only name + WhatsApp. Email, institute, status and student ID are admin controlled. */
export async function POST(req: Request) {
  const r = await studentForApi(); if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  const p = z.object({ fullName: nameField, whatsapp: phoneField }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 422 });
  await exec('UPDATE profiles SET full_name=?, whatsapp=?, updated_at=? WHERE id=?', [p.data.fullName, p.data.whatsapp, new Date(), r.ctx.user.id]);
  return NextResponse.json({ ok: true });
}

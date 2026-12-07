import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/admin-auth';
import { rows } from '@/lib/db';

// Neutralise spreadsheet formula injection (=,+,-,@) in user-supplied values.
const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
export async function GET(req: Request) {
  if (!(await getAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const p = new URL(req.url).searchParams; const q = (p.get('q') ?? '').toLowerCase(); const from = p.get('from'); const to = p.get('to');
  const w: string[] = []; const a: unknown[] = [];
  if (from) { w.push('r.created_at >= ?'); a.push(new Date(from)); } if (to) { w.push('r.created_at < ?'); a.push(new Date(new Date(to).getTime() + 864e5)); }
  const data = await rows<any>(`SELECT r.reg_code, r.hosting_email, r.created_at, s.full_name, s.email, s.whatsapp FROM registrations r JOIN students s ON s.id=r.student_id ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY r.created_at DESC LIMIT 50000`, a);
  const out = data.filter((r) => !q || [r.reg_code, r.hosting_email, r.full_name, r.email, r.whatsapp].some((v: string) => v.toLowerCase().includes(q)));
  const csv = ['Registration ID,Name,Email,WhatsApp,Hosting Email,Registered At', ...out.map((r) => [r.reg_code, r.full_name, r.email, r.whatsapp, r.hosting_email, r.created_at].map(cell).join(','))].join('\r\n');
  return new NextResponse('\uFEFF' + csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="seminar-registrations.csv"', 'Cache-Control': 'no-store' } });
}

import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/admin-auth';
import { rows } from '@/lib/db';

// Neutralise spreadsheet formula injection (=,+,-,@) in user-supplied values.
const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
export async function GET(req: Request) {
  if (!(await getAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const q = (new URL(req.url).searchParams.get('q') ?? '').toLowerCase();
  const data = await rows<any>(`SELECT sa.student_code, p.full_name, p.email, p.hosting_email, p.whatsapp, i.name AS institute, p.account_status, p.created_at
    FROM profiles p JOIN institutes i ON i.id = p.institute_id LEFT JOIN student_accounts sa ON sa.user_id = p.id ORDER BY p.created_at DESC LIMIT 50000`);
  const out = data.filter((r) => !q || [r.student_code, r.full_name, r.email, r.hosting_email, r.whatsapp, r.institute].some((v) => String(v ?? '').toLowerCase().includes(q)));
  const csv = ['Student ID,Name,Account Email,Hosting Purchase Email,WhatsApp,Institute,Status,Created At', ...out.map((r) => [r.student_code, r.full_name, r.email, r.hosting_email, r.whatsapp, r.institute, r.account_status, r.created_at].map(cell).join(','))].join('\r\n');
  return new NextResponse('\uFEFF' + csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="student-accounts.csv"', 'Cache-Control': 'no-store' } });
}

import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getAdmin } from '@/lib/admin-auth';
import { rows, exec } from '@/lib/db';

/** GET ?audience=student|admin → the caller's own notifications (admin feed only for admins). POST → mark read. */
export async function GET(req: Request) {
  const u = await getSessionUser(); if (!u) return NextResponse.json({ items: [] }, { status: 401 });
  const aud = new URL(req.url).searchParams.get('audience');
  if (aud === 'admin') { if (!(await getAdmin())) return NextResponse.json({ items: [] }, { status: 403 }); return NextResponse.json({ items: await rows("SELECT id,title,body,link,read_at,created_at FROM notifications WHERE audience='admin' ORDER BY created_at DESC LIMIT 15") }); }
  return NextResponse.json({ items: await rows("SELECT id,title,body,link,read_at,created_at FROM notifications WHERE audience='student' AND user_id=? ORDER BY created_at DESC LIMIT 15", [u.id]) });
}
export async function POST(req: Request) {
  const u = await getSessionUser(); if (!u) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const aud = new URL(req.url).searchParams.get('audience'); const now = new Date();
  if (aud === 'admin') { if (await getAdmin()) await exec("UPDATE notifications SET read_at=? WHERE audience='admin' AND read_at IS NULL", [now]); }
  else await exec("UPDATE notifications SET read_at=? WHERE audience='student' AND user_id=? AND read_at IS NULL", [now, u.id]);
  return NextResponse.json({ ok: true });
}

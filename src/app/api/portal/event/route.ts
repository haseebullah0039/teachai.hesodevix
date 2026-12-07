import { NextResponse } from 'next/server';
import { studentForApi } from '@/lib/portal';
import { allow } from '@/lib/ratelimit';
import { exec, uuid } from '@/lib/db';

/** Records referral/coupon copy+open events. The VALUE logged is read from the server config — never trusted from the client. */
export async function POST(req: Request) {
  const r = await studentForApi(); if ('error' in r) return NextResponse.json({ error: r.error }, { status: r.status });
  if (!(await allow('event', 60, 600))) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  const { type } = await req.json().catch(() => ({}));
  const { ctx } = r; const c = ctx.campaign;
  if (!ctx.verified) return NextResponse.json({ error: 'Verify your email first.' }, { status: 403 });
  if (type === 'referral_copy' || type === 'referral_open') {
    if (!c.referral_visible || !c.referral_url) return NextResponse.json({ error: 'Not available' }, { status: 403 });
    await exec('INSERT INTO referral_events (id, user_id, event_type, url) VALUES (?,?,?,?)', [uuid(), ctx.user.id, type === 'referral_copy' ? 'copy' : 'open', c.referral_url]);
  } else if (type === 'coupon_copy') {
    if (!c.coupon_visible || !c.coupon_code) return NextResponse.json({ error: 'Not available' }, { status: 403 });
    await exec('INSERT INTO coupon_events (id, user_id, coupon_code) VALUES (?,?,?)', [uuid(), ctx.user.id, c.coupon_code]);
  } else return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  return NextResponse.json({ ok: true });
}

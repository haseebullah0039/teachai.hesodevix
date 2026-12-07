import Link from 'next/link';
import { requireStudent, offerState } from '@/lib/portal';
import { one } from '@/lib/db';
import { Badge, Field, dt } from '@/components/ui';
import WindowTimer from '@/components/WindowTimer';

export default async function Overview() {
  const ctx = await requireStudent(); const { profile } = ctx; const c = ctx.campaign; const st = offerState(ctx.offer, c);
  const sub = await one<any>('SELECT s.submission_code, s.verification_status, s.submitted_at, r.status AS refund_status FROM purchase_submissions s LEFT JOIN refund_requests r ON r.submission_id=s.id WHERE s.user_id=? AND s.superseded=0', [ctx.user.id]);
  return (<div className="space-y-8"><h1 className="text-3xl font-extrabold">Welcome, <span className="grad-text">{profile.full_name}</span></h1>
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="card lg:col-span-2"><h2 className="mb-4 font-semibold">Profile information</h2><dl className="grid gap-4 sm:grid-cols-2">
        <Field k="Student name" v={profile.full_name} /><Field k="Email address" v={<>{profile.email} {ctx.verified ? <span className="text-xs text-emerald-300">✓ verified</span> : <span className="text-xs text-amber-300">not verified</span>}</>} />
        <Field k="Hosting purchase email" v={profile.hosting_email || profile.email} /><Field k="WhatsApp number" v={profile.whatsapp} /><Field k="Institute" v={profile.institutes?.name} /><Field k="Student ID" v={<span className="font-mono">{ctx.studentCode}</span>} /><Field k="Account status" v={<Badge s={profile.account_status} />} /></dl></section>
      <section className="card"><h2 className="mb-3 font-semibold">Your Hosting Purchase Submission Window</h2>
        {st === 'active' ? <WindowTimer expiresAt={ctx.offer!.expires_at!} serverNow={Date.now()} /> : <div><Badge s={st} /><p className="mt-3 text-sm text-white/60">{st === 'inactive' ? 'The window starts when an administrator activates your hosting offer.' : st === 'expired' ? 'Your window has expired. Contact support if you need an extension.' : 'Your offer is disabled. Contact support.'}</p></div>}
        <Link href="/dashboard/offer" className="btn-ghost mt-4 !py-2 text-sm">View referral & coupon →</Link></section></div>
    <section className="card"><h2 className="mb-4 font-semibold">Submission & refund status</h2>{sub ? <dl className="grid gap-4 sm:grid-cols-4"><Field k="Submission ID" v={<span className="font-mono">{sub.submission_code}</span>} /><Field k="Submitted" v={dt(sub.submitted_at)} />
      <Field k="Verification" v={<Badge s={sub.verification_status} />} /><Field k="Refund" v={sub.refund_status ? <Badge s={sub.refund_status} /> : '—'} /></dl> : <p className="text-white/60">No purchase submitted yet. <Link href="/dashboard/instructions" className="underline">Read the instructions</Link> to get started.</p>}</section></div>);
}

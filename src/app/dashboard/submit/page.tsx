import Link from 'next/link';
import { requireStudent, submissionBlock, offerState } from '@/lib/portal';
import { one } from '@/lib/db';
import SubmitForm from '@/components/SubmitForm';
import WindowTimer from '@/components/WindowTimer';
import { Badge } from '@/components/ui';

export default async function Submit() {
  const ctx = await requireStudent();
  const live = await one<any>('SELECT submission_code, verification_status, student_feedback FROM purchase_submissions WHERE user_id=? AND superseded=0', [ctx.user.id]);
  const resub = live?.verification_status === 'additional_info_required';
  const block = resub ? (ctx.verified ? null : 'Verify your email first.') : submissionBlock(ctx);
  const st = offerState(ctx.offer, ctx.campaign);
  return (<div className="max-w-3xl space-y-6"><h1 className="text-3xl font-extrabold">Submit Purchase Details</h1>
    {st === 'active' && <section className="card"><h2 className="mb-2 font-semibold">Your Hosting Purchase Submission Window</h2><WindowTimer expiresAt={ctx.offer!.expires_at!} serverNow={Date.now()} /></section>}
    {live && !resub ? <div className="card"><p>You have already submitted your purchase (<span className="font-mono">{live.submission_code}</span>) — <Badge s={live.verification_status} />.</p><Link href="/dashboard/submissions" className="btn-ghost mt-4">View my submissions</Link></div>
      : block ? <div className="card"><div className="mb-2 text-2xl">{st === 'expired' ? '⌛' : '🔒'}</div><p className="font-semibold">{st === 'expired' ? 'Submission window expired' : 'Submission unavailable'}</p><p className="mt-1 text-white/70">{block}</p><Link href="/dashboard/chat" className="btn-ghost mt-4">Contact support</Link></div>
      : <>{resub && <div className="rounded-xl border border-orange-400/50 bg-orange-400/10 p-4 text-orange-200" role="alert"><strong>Additional information required.</strong> {live?.student_feedback}</div>}
        <SubmitForm providerPlan={`${ctx.campaign.provider_name} ${ctx.campaign.plan_name}`} student={{ name: ctx.profile.full_name, email: ctx.profile.email, hostingEmail: ctx.profile.hosting_email || ctx.profile.email, whatsapp: ctx.profile.whatsapp, institute: ctx.profile.institutes?.name ?? '', code: ctx.studentCode }} /></>}</div>);
}

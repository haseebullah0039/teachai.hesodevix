import Link from 'next/link';
import { requireStudent, offerState } from '@/lib/portal';
import CopyCard from '@/components/CopyCard';
import WindowTimer from '@/components/WindowTimer';
import { Badge } from '@/components/ui';

export default async function Offer() {
  const ctx = await requireStudent(); const c = ctx.campaign;
  const campaignOver = !!c.campaign_expires_at && new Date(c.campaign_expires_at).getTime() <= Date.now();
  const st = offerState(ctx.offer, c);
  const locked = !ctx.verified ? 'Verify your email to unlock your referral link and coupon.' : campaignOver ? 'This campaign has ended.' : null;
  return (<div className="space-y-6"><div><h1 className="text-3xl font-extrabold">{c.provider_name} {c.plan_name} Offer</h1><p className="mt-1 text-white/60">Only the {c.provider_name} {c.plan_name} is the designated purchase for this campaign.</p></div>
    <div className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 font-semibold text-amber-200" role="note">Buy with the hosting email you gave us when creating your account: <span className="break-all underline">{ctx.profile.hosting_email || ctx.profile.email}</span>. Open the referral link in a Chrome <strong>Incognito</strong> window and pay with an international bank card (NayaPay works; JazzCash, UPaisa and SadaPay cards do not work). <Link href="/dashboard/instructions" className="underline">See the full steps →</Link></div>
    {locked ? <p className="card text-white/70">{locked}</p> : <div className="grid gap-6 md:grid-cols-2">
      {c.referral_visible && c.referral_url ? <CopyCard title="Card 1 · Affiliate Referral Link" value={c.referral_url} kind="referral" buttonLabel="Copy Referral Link" openUrl /> : <div className="card text-white/60">The referral link is not available right now.</div>}
      {c.coupon_visible && c.coupon_code ? <CopyCard title="Card 2 · Coupon Code" value={c.coupon_code} kind="coupon" buttonLabel="Copy Coupon Code" /> : <div className="card text-white/60">The coupon code is not available right now.</div>}</div>}
    <section className="card"><h2 className="mb-2 font-semibold">Your submission window</h2>{st === 'active' ? <WindowTimer expiresAt={ctx.offer!.expires_at!} serverNow={Date.now()} /> : <div className="flex items-center gap-3"><Badge s={st} /><span className="text-sm text-white/60">{st === 'inactive' ? 'An administrator will activate your offer; the clock starts then.' : st === 'expired' ? 'Contact support if you need an extension.' : 'Contact support.'}</span></div>}</section>
    <section className="card"><h2 className="mb-2 font-semibold">Refund</h2><p className="text-white/80">Eligible students who successfully complete the required {c.provider_name} {c.plan_name} purchase and submit valid purchase documents are eligible for a refund of <strong>PKR {c.refund_amount_pkr.toLocaleString('en-US')}</strong>.</p>
      <p className="mt-2 text-sm text-white/60">Processing target: {c.refund_target_text} The target applies after verification — it is not automatic approval of every submission; administrators approve or reject each request.</p></section>
    <Link href="/dashboard/instructions" className="btn-primary">Read purchase instructions →</Link></div>);
}

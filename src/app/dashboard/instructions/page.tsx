import Link from 'next/link';
import { requireStudent } from '@/lib/portal';
import { purchaseSteps } from '@/lib/steps';

export default async function Instructions() {
  const { campaign: c, profile } = await requireStudent();
  const hostingEmail = profile.hosting_email || profile.email;
  const steps = purchaseSteps({ provider: c.provider_name, plan: c.plan_name, coupon: c.coupon_code ?? '', hostingEmail });
  return (<div className="max-w-3xl space-y-6"><h1 className="text-3xl font-extrabold">How to Buy &amp; Submit</h1>
    <div className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 font-semibold text-amber-200" role="note">Buy {c.provider_name} with this email — the one you gave us when creating your account: <span className="break-all underline">{hostingEmail}</span></div>
    <ol className="space-y-3">{steps.map((s, i) => <li key={i} className={`card flex items-start gap-4 !p-4 ${s.warn ? '!border-red-400/50 !bg-red-400/10' : ''}`}>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s.warn ? 'bg-red-500' : 'grad-bg'}`}>{s.warn ? '!' : i + 1}</span>
      <div><div className={`pt-0.5 font-semibold ${s.warn ? 'text-red-200' : ''}`}>{s.title}</div>{s.detail && <p className="mt-1 text-sm text-white/65">{s.detail}</p>}</div></li>)}</ol>
    <p className="text-sm text-white/50">Prices, discounts and plan features are set by {c.provider_name} and are not stated here.</p>
    <div className="flex flex-wrap gap-3"><Link href="/dashboard/offer" className="btn-ghost">Referral &amp; coupon</Link><Link href="/dashboard/submit" className="btn-primary">Submit purchase details</Link></div></div>);
}

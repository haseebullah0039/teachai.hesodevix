import Link from 'next/link';
import { requireStudent } from '@/lib/portal';

export default async function Instructions() {
  const { campaign: c, profile } = await requireStudent();
  const steps = ['Copy your referral link.', 'Copy your coupon code.', `Open ${c.provider_name} through the referral link.`, `Select the ${c.plan_name.replace(/ plan$/i, '')} hosting plan.`, 'Apply the provided coupon code.', 'Complete your purchase.', 'Make sure your purchase email matches your registered student email.', 'Download your invoice (PDF).', 'Capture a screenshot showing your completed order.', 'Return to your dashboard and submit both documents.'];
  return (<div className="max-w-3xl space-y-6"><h1 className="text-3xl font-extrabold">Purchase Instructions</h1>
    <div className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 font-semibold text-amber-200" role="note">Before purchasing, make sure you use the same email address that you used when creating your student account ({profile.email}).</div>
    <ol className="space-y-3">{steps.map((s, i) => <li key={i} className="card flex items-start gap-4 !p-4"><span className="grad-bg flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold">{i + 1}</span><span className="pt-1">{s}</span></li>)}</ol>
    <p className="text-sm text-white/50">Prices, discounts and plan features are set by {c.provider_name} and are not stated here.</p>
    <div className="flex gap-3"><Link href="/dashboard/offer" className="btn-ghost">Referral & coupon</Link><Link href="/dashboard/submit" className="btn-primary">Submit purchase details</Link></div></div>);
}

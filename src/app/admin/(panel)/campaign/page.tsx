import { getCampaign } from '@/lib/portal';
import { getSettings } from '@/lib/settings';
import { utcToZonedLocal } from '@/lib/tz';
import ActionForm from '@/components/ActionForm';
import { saveCampaign, bulkActivate } from '../../portal-actions';

export default async function Campaign() {
  const c = await getCampaign(); const tz = (await getSettings()).seminar_timezone;
  const T = (n: string, l: string, v: string | number | null, type = 'text', hint?: string) => <div><label className="label" htmlFor={n}>{l}</label><input id={n} name={n} type={type} defaultValue={v ?? ''} className="input" />{hint && <p className="mt-1 text-xs text-white/50">{hint}</p>}</div>;
  const C = (n: string, l: string, v: boolean) => <label className="flex items-center gap-2"><input type="checkbox" name={n} defaultChecked={v} /> {l}</label>;
  return (<div className="max-w-4xl space-y-8"><h1 className="text-2xl font-bold">Referral, coupon & campaign controls</h1>
    <ActionForm action={saveCampaign} submitLabel="Save campaign settings" className="space-y-8">
      <section className="card grid gap-4 md:grid-cols-2"><h2 className="font-semibold md:col-span-2">Hosting offer</h2>
        {T('provider_name', 'Provider', c.provider_name)}{T('plan_name', 'Plan name', c.plan_name)}
        <div className="md:col-span-2">{T('referral_url', 'Referral URL (official affiliate link)', c.referral_url, 'url')}</div>
        {T('coupon_code', 'Coupon code', c.coupon_code, 'text', 'Saved exactly as typed, including spaces and capitalisation.')}
        {T('refund_amount_pkr', 'Refund amount (PKR)', c.refund_amount_pkr, 'number')}
        <div className="md:col-span-2">{T('refund_target_text', 'Refund processing target (shown to students)', c.refund_target_text)}</div>
        {T('default_validity_hours', 'Default submission validity (hours)', c.default_validity_hours, 'number', 'Applies when an offer is activated. Existing windows are not changed.')}
        {T('campaign_expires_local', `Campaign expiry (${tz}; empty = none)`, utcToZonedLocal(c.campaign_expires_at, tz), 'datetime-local')}</section>
      <section className="card grid gap-3 md:grid-cols-2"><h2 className="font-semibold md:col-span-2">Account & campaign controls</h2>
        {C('registration_open', 'New account creation open', c.registration_open)}{C('login_enabled', 'Student login enabled', c.login_enabled)}{C('referral_visible', 'Referral link visible to students', c.referral_visible)}
        {C('coupon_visible', 'Coupon code visible to students', c.coupon_visible)}{C('submissions_open', 'Purchase submissions open', c.submissions_open)}{C('guest_chat_enabled', 'Allow guest (not signed in) live chat', c.guest_chat_enabled)}</section></ActionForm>
    <section className="card"><h2 className="mb-2 font-semibold">Bulk activation</h2><p className="mb-3 text-sm text-white/60">Activate the offer (starting each student's submission window now) for every active account whose offer is still inactive.</p>
      <ActionForm action={bulkActivate} submitLabel="Activate all inactive offers" confirm="Start the submission window for ALL students with an inactive offer?" /></section></div>);
}

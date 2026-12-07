import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one, rows } from '@/lib/db';
import { getCampaign, offerState } from '@/lib/portal';
import { Badge, Field, dt } from '@/components/ui';
import ActionForm from '@/components/ActionForm';
import { updateStudent, verifyEmailManually, setAccountStatus, deleteAccount, offerAction } from '../../../portal-actions';
import WindowTimer from '@/components/WindowTimer';

export default async function Student({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const p = await one<any>('SELECT p.*, i.name AS institute_name FROM profiles p JOIN institutes i ON i.id = p.institute_id WHERE p.id = ?', [id]); if (!p) notFound(); p.institutes = { name: p.institute_name };
  const [sc, offer, insts, subs, c, conv] = await Promise.all([
    one<any>('SELECT student_code FROM student_accounts WHERE user_id = ?', [id]), one<any>('SELECT * FROM hosting_offers WHERE user_id = ?', [id]), rows<any>('SELECT id, name FROM institutes ORDER BY sort_order'),
    rows<any>('SELECT id, submission_code, verification_status, submitted_at, superseded FROM purchase_submissions WHERE user_id = ? ORDER BY submitted_at DESC', [id]), getCampaign(), one<any>('SELECT id FROM live_chat_conversations WHERE user_id = ?', [id])]);
  const emailVerified = !!(await one<any>('SELECT email_verified_at FROM users WHERE id = ?', [id]))?.email_verified_at;
  const st = offerState(offer, c); const hid = <input type="hidden" name="id" value={id} />;
  return (<div className="max-w-5xl space-y-6"><Link href="/admin/accounts" className="text-sm underline">← All students</Link>
    <div className="flex flex-wrap items-center gap-4"><h1 className="text-2xl font-bold">{p.full_name}</h1><Badge s={p.account_status} /><span className="font-mono text-white/60">{sc?.student_code}</span></div>
    <section className="card"><dl className="grid gap-4 sm:grid-cols-4"><Field k="Email" v={p.email} /><Field k="Hosting purchase email" v={p.hosting_email} /><Field k="Email verified" v={emailVerified ? 'Yes' : 'No — pending'} /><Field k="WhatsApp" v={p.whatsapp} /><Field k="Institute" v={p.institutes?.name} /><Field k="Registered" v={dt(p.created_at)} /></dl>
      <div className="mt-4 flex gap-4 text-sm">{conv && <Link className="underline" href={`/admin/chat?c=${conv.id}`}>View student chat</Link>}</div></section>
    <section className="card"><h2 className="mb-4 font-semibold">Edit student information</h2><ActionForm action={updateStudent} submitLabel="Save changes" className="grid gap-4 sm:grid-cols-3">{hid}
      <div><label className="label">Full name</label><input name="fullName" defaultValue={p.full_name} className="input" required /></div><div><label className="label">WhatsApp</label><input name="whatsapp" defaultValue={p.whatsapp} className="input" required /></div>
      <div><label className="label">Institute</label><select name="instituteId" defaultValue={p.institute_id} className="input">{insts.map((i) => <option key={i.id} value={i.id} className="text-black">{i.name}</option>)}</select></div></ActionForm></section>
    <section className="card space-y-5"><div className="flex flex-wrap items-center gap-3"><h2 className="font-semibold">Hosting offer & submission window</h2><Badge s={st} /></div>
      <dl className="grid gap-4 sm:grid-cols-4"><Field k="Activated" v={dt(offer.activated_at)} /><Field k="Expires" v={dt(offer.expires_at)} /><Field k="Validity override" v={offer.validity_hours ? `${offer.validity_hours} h` : `Default (${c.default_validity_hours} h)`} /><Field k="Remaining" v={st === 'active' ? <WindowTimer expiresAt={offer.expires_at} serverNow={Date.now()} /> : '—'} /></dl>
      <div className="grid gap-4 md:grid-cols-2">
        <ActionForm action={offerAction} submitLabel="Activate offer" className="space-y-2">{hid}<input type="hidden" name="op" value="activate" /><label className="label">Hours (empty = {offer.validity_hours ?? c.default_validity_hours})</label><input name="hours" type="number" min={1} className="input" /></ActionForm>
        <ActionForm action={offerAction} submitLabel="Extend window" className="space-y-2">{hid}<input type="hidden" name="op" value="extend" /><label className="label">Extend by (hours)</label><input name="hours" type="number" min={1} required className="input" /></ActionForm>
        <ActionForm action={offerAction} submitLabel="Set expiry" className="space-y-2">{hid}<input type="hidden" name="op" value="set_expiry" /><label className="label">New expiry (seminar timezone)</label><input name="expires_local" type="datetime-local" required className="input" /></ActionForm>
        <ActionForm action={offerAction} submitLabel="Save custom validity" className="space-y-2">{hid}<input type="hidden" name="op" value="set_validity" /><label className="label">Custom validity hours (empty = use global default)</label><input name="hours" type="number" min={1} defaultValue={offer.validity_hours ?? ''} className="input" /></ActionForm></div>
      <div className="flex flex-wrap gap-3 border-t border-white/10 pt-4">
        <ActionForm action={offerAction} submitLabel="Disable offer" danger confirm="Disable this student's hosting offer? They will not be able to submit." className="inline">{hid}<input type="hidden" name="op" value="disable" /></ActionForm>
        <ActionForm action={offerAction} submitLabel="Re-enable offer" className="inline">{hid}<input type="hidden" name="op" value="reenable" /></ActionForm></div></section>
    <section className="card"><h2 className="mb-3 font-semibold">Submissions</h2>{subs.length ? <ul className="space-y-2">{subs.map((s) => <li key={s.id} className="flex items-center gap-3 text-sm"><Link className="font-mono underline" href={`/admin/submissions/${s.id}`}>{s.submission_code}</Link><Badge s={s.verification_status} />{s.superseded && <span className="text-white/40">superseded</span>}<span className="text-white/50">{dt(s.submitted_at)}</span></li>)}</ul> : <p className="text-white/50">None.</p>}</section>
    <section className="card"><h2 className="mb-3 font-semibold">Account actions</h2><div className="flex flex-wrap gap-3">
      {!emailVerified && <ActionForm action={verifyEmailManually} submitLabel="Mark email as verified" className="inline">{hid}</ActionForm>}
      {p.account_status !== 'active' && <ActionForm action={setAccountStatus} submitLabel="Activate account" className="inline">{hid}<input type="hidden" name="status" value="active" /></ActionForm>}
      {p.account_status !== 'suspended' && <ActionForm action={setAccountStatus} submitLabel="Suspend account" danger confirm="Suspend this account? The student will be signed out and blocked." className="inline">{hid}<input type="hidden" name="status" value="suspended" /></ActionForm>}
      {p.account_status !== 'deactivated' && <ActionForm action={setAccountStatus} submitLabel="Deactivate account" danger confirm="Deactivate this account? The student will be blocked from signing in." className="inline">{hid}<input type="hidden" name="status" value="deactivated" /></ActionForm>}
      <ActionForm action={deleteAccount} submitLabel="Delete account permanently" danger confirm="PERMANENTLY delete this student, their submissions, uploaded documents and chat? This cannot be undone. Only an anonymous audit entry is kept." className="inline">{hid}</ActionForm></div></section></div>);
}

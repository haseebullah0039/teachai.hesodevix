import Link from 'next/link';
import { notFound } from 'next/navigation';
import { one } from '@/lib/db';
import { Badge, Field, dt } from '@/components/ui';
import ActionForm from '@/components/ActionForm';
import { reviewSubmission } from '../../../portal-actions';

export default async function Review({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await one<any>('SELECT s.*, p.id AS pid, p.full_name, p.email, p.whatsapp, i.name AS institute, sa.student_code FROM purchase_submissions s JOIN profiles p ON p.id = s.user_id JOIN institutes i ON i.id = p.institute_id LEFT JOIN student_accounts sa ON sa.user_id = p.id WHERE s.id = ?', [id]); if (!s) notFound();
  const rf = await one<any>('SELECT * FROM refund_requests WHERE submission_id = ?', [id]); const p = { id: s.pid, full_name: s.full_name, email: s.email, whatsapp: s.whatsapp, institutes: { name: s.institute } }; const sc = { student_code: s.student_code };
  const O = (xs: string[], cur: string) => xs.map((x) => <option key={x} value={x} selected={x === cur} className="text-black">{x.replace(/_/g, ' ')}</option>);
  return (<div className="max-w-6xl space-y-6"><Link href="/admin/submissions" className="text-sm underline">← All submissions</Link>
    <div className="flex flex-wrap items-center gap-3"><h1 className="font-mono text-2xl font-bold">{s.submission_code}</h1><Badge s={s.verification_status} />{rf && <Badge s={rf.status} />}{s.superseded && <span className="text-sm text-white/50">superseded</span>}</div>
    <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200">A screenshot or matching email is not proof of a commission-eligible purchase. Confirm in the official Hosting.com affiliate dashboard (or provider API) before choosing “Verified”.</div>
    <section className="card"><dl className="grid gap-4 sm:grid-cols-3"><Field k="Student" v={<Link className="underline" href={`/admin/accounts/${p.id}`}>{p.full_name} ({sc?.student_code})</Link>} /><Field k="Registered email" v={p.email} /><Field k="WhatsApp" v={p.whatsapp} /><Field k="Institute" v={p.institutes?.name} /><Field k="Submitted" v={dt(s.submitted_at)} />
      <Field k="Refund amount (snapshot)" v={rf ? `PKR ${rf.amount_pkr.toLocaleString('en-US')}` : '—'} /><Field k="Refund completed" v={rf?.completed_at ? `${dt(rf.completed_at)} · Ref ${rf.transaction_ref}` : '—'} /><Field k="Student note" v={s.note} /><Field k="Verified via" v={s.verified_via} /></dl></section>
    <section className="card"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Documents</h2><a className="btn-ghost !py-2" href={`/api/admin/files/${s.id}/zip`}>⬇ Download both (ZIP)</a></div>
      <div className="grid gap-5 md:grid-cols-2">
        <div><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Invoice (PDF)</h3><span className="flex gap-3 text-sm"><a className="underline" target="_blank" href={`/api/admin/files/${s.id}/invoice`}>Open</a><a className="underline" href={`/api/admin/files/${s.id}/invoice?download=1`}>Download</a></span></div><iframe title="Invoice preview" src={`/api/admin/files/${s.id}/invoice`} className="h-96 w-full rounded-lg bg-white" /></div>
        <div><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Order screenshot</h3><span className="flex gap-3 text-sm"><a className="underline" target="_blank" href={`/api/admin/files/${s.id}/screenshot`}>Open</a><a className="underline" href={`/api/admin/files/${s.id}/screenshot?download=1`}>Download</a></span></div>{/* eslint-disable-next-line @next/next/no-img-element */}<img alt="Order screenshot" src={`/api/admin/files/${s.id}/screenshot`} className="max-h-96 w-full rounded-lg bg-black/30 object-contain" /></div></div></section>
    <section className="card"><h2 className="mb-4 font-semibold">Review, verification & refund</h2>
      <ActionForm action={reviewSubmission} submitLabel="Save review" className="grid gap-4 md:grid-cols-2"><input type="hidden" name="id" value={id} />
        <div><label className="label">Verification status</label><select name="verification_status" className="input">{O(['pending', 'under_review', 'verified', 'rejected', 'additional_info_required'], s.verification_status)}</select></div>
        <div><label className="label">Verified via (required for “verified”)</label><select name="verified_via" className="input"><option value="" className="text-black">—</option><option value="affiliate_dashboard" selected={s.verified_via === 'affiliate_dashboard'} className="text-black">Affiliate dashboard report</option><option value="provider_api" selected={s.verified_via === 'provider_api'} className="text-black">Provider API / webhook</option></select></div>
        <div><label className="label">Refund status</label><select name="refund_status" className="input">{O(['submitted', 'under_review', 'approved', 'processing', 'refunded', 'rejected', 'additional_info_required'], rf?.status ?? 'submitted')}</select></div>
        <div><label className="label">Transaction reference (required for “refunded”)</label><input name="transaction_ref" defaultValue={rf?.transaction_ref ?? ''} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Message to student (rejection reason / what is needed)</label><textarea name="student_feedback" rows={2} defaultValue={s.student_feedback ?? ''} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Internal notes (never shown to the student)</label><textarea name="admin_notes" rows={2} defaultValue={s.admin_notes ?? ''} className="input" /></div></ActionForm></section></div>);
}

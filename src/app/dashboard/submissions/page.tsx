import { PAYOUT_METHODS, maskAccount } from '@/lib/validation';
import { requireStudent } from '@/lib/portal';
import { rows } from '@/lib/db';
import { Badge, Field, dt } from '@/components/ui';

export default async function Submissions() {
  const ctx = await requireStudent();
  const data = await rows<any>('SELECT s.id, s.submission_code, s.submitted_at, s.verification_status, s.student_feedback, s.superseded, r.status AS refund_status, r.amount_pkr, r.student_feedback AS refund_feedback, r.transaction_ref, r.payout_method, r.payout_account_name, r.payout_account_number, r.completed_at FROM purchase_submissions s LEFT JOIN refund_requests r ON r.submission_id = s.id WHERE s.user_id = ? ORDER BY s.submitted_at DESC', [ctx.user.id]);
  return (<div className="max-w-4xl space-y-6"><h1 className="text-3xl font-extrabold">My Submissions</h1>
    {!data.length && <p className="card text-white/60">You have not submitted anything yet.</p>}
    {data.map((s) => { const feedback = [s.student_feedback, s.refund_feedback].filter((x, i, a) => x && a.indexOf(x) === i).join(' · ');
      return (<article key={s.id} className={`card ${s.superseded ? 'opacity-60' : ''}`}><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-mono text-lg font-bold">{s.submission_code}</h2>{s.superseded && <span className="text-xs text-white/50">Replaced by a newer submission</span>}</div>
        <dl className="grid gap-4 sm:grid-cols-3"><Field k="Student" v={ctx.profile.full_name} /><Field k="Hosting purchase email" v={ctx.profile.hosting_email || ctx.profile.email} /><Field k="Institute" v={ctx.profile.institutes?.name} /><Field k="Provider" v="Hosting.com" /><Field k="Submitted" v={dt(s.submitted_at)} />
          <Field k="Verification" v={<Badge s={s.verification_status} />} /><Field k="Refund to" v={s.payout_method ? `${PAYOUT_METHODS[s.payout_method as keyof typeof PAYOUT_METHODS]} · ${s.payout_account_name} · ${maskAccount(s.payout_account_number)}` : '—'} /><Field k="Refund status" v={s.refund_status ? <Badge s={s.refund_status} /> : '—'} /><Field k="Refund amount" v={s.amount_pkr != null ? `PKR ${Number(s.amount_pkr).toLocaleString('en-US')}` : '—'} />
          {s.refund_status === 'refunded' && <Field k="Refund completed" v={<>{dt(s.completed_at)} · Ref {s.transaction_ref}</>} />}</dl>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">{(['invoice', 'screenshot'] as const).map((k) => <span key={k} className="flex gap-2 rounded-lg bg-white/5 px-3 py-2"><span>{k === 'invoice' ? 'Invoice (PDF)' : 'Order screenshot'}</span><a className="underline" href={`/api/portal/files/${s.id}/${k}`} target="_blank" rel="noopener noreferrer">View</a><a className="underline" href={`/api/portal/files/${s.id}/${k}?download=1`}>Download</a></span>)}</div>
        {feedback && <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 text-sm"><div className="text-xs uppercase text-white/50">Admin feedback</div>{feedback}</div>}</article>); })}</div>);
}

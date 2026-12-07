import Link from 'next/link';
import { one, rows } from '@/lib/db';
import { notifyAdmins } from '@/lib/audit';

const n = async (sql: string, p: unknown[] = []) => Number((await one<{ c: number }>(`SELECT COUNT(*) AS c FROM ${sql}`, p))?.c ?? 0);
export default async function Overview() {
  const cutoff = new Date(Date.now() - 2 * 3600e3);
  const [accts, active, offers, subs, pend, ver, rej, refPend, refDone, chats, refCopies, couponCopies, seminar] = await Promise.all([
    n('profiles'), n("profiles WHERE account_status='active'"), n("hosting_offers WHERE status='active' AND expires_at > ?", [new Date()]), n('purchase_submissions WHERE superseded=0'),
    n("purchase_submissions WHERE superseded=0 AND verification_status IN ('pending','under_review')"), n("purchase_submissions WHERE verification_status='verified'"), n("purchase_submissions WHERE verification_status='rejected'"),
    n("refund_requests WHERE status IN ('submitted','under_review','approved','processing')"), n("refund_requests WHERE status='refunded'"), n("live_chat_conversations WHERE status='open'"), n("referral_events WHERE event_type='copy'"), n('coupon_events'), n('registrations')]);
  const overdue = await rows<{ id: string; submission_code: string }>("SELECT id, submission_code FROM purchase_submissions WHERE superseded=0 AND verification_status IN ('pending','under_review') AND submitted_at < ? LIMIT 20", [cutoff]);
  for (const o of overdue) await notifyAdmins('Submission awaiting review > 2 hours', o.submission_code, `/admin/submissions/${o.id}`, `overdue:${o.id}`);
  const tiles: [string, number, string?][] = [['Student accounts', accts, '/admin/accounts'], ['Active accounts', active], ['Active offer windows', offers], ['Submissions', subs, '/admin/submissions'], ['Awaiting review', pend, '/admin/submissions?v=pending'], ['Verified', ver], ['Rejected', rej],
    ['Refunds in progress', refPend], ['Refunds completed', refDone], ['Open chats', chats, '/admin/chat?s=open'], ['Referral link copies', refCopies], ['Coupon copies', couponCopies], ['Seminar registrations', seminar, '/admin/students']];
  return (<div><h1 className="mb-6 text-2xl font-bold">Overview</h1>
    {overdue.length > 0 && <div className="mb-6 rounded-xl border border-orange-400/50 bg-orange-400/10 p-4 text-sm text-orange-200" role="alert">⚠ {overdue.length} submission(s) have waited more than 2 hours for review — the refund processing target runs from verification, so please review promptly.</div>}
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{tiles.map(([l, v, h]) => { const inner = <><div className="text-3xl font-extrabold">{v}</div><div className="text-sm text-white/60">{l}</div></>; return h ? <Link key={l} href={h} className="card !p-4 hover:border-brand-hiso/50">{inner}</Link> : <div key={l} className="card !p-4">{inner}</div>; })}</div>
    <p className="mt-8 text-sm text-white/50">Referral copies and coupon copies measure student interest — they are not purchases. Only mark purchases verified after checking official affiliate reporting.</p></div>);
}

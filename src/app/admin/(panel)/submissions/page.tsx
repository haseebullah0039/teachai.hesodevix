import Link from 'next/link';
import { rows } from '@/lib/db';
import { Badge, dt } from '@/components/ui';

export default async function Submissions({ searchParams }: { searchParams: Promise<{ v?: string; r?: string; q?: string }> }) {
  const { v = '', r = '', q = '' } = await searchParams;
  const w: string[] = []; const a: unknown[] = [];
  if (v) { w.push('s.verification_status = ?'); a.push(v); } if (r) { w.push('rf.status = ?'); a.push(r); }
  const data = await rows<any>(`SELECT s.id, s.submission_code, s.submitted_at, s.verification_status, s.superseded, p.full_name, p.email, p.whatsapp, i.name AS institute, rf.status AS refund_status
    FROM purchase_submissions s JOIN profiles p ON p.id = s.user_id JOIN institutes i ON i.id = p.institute_id LEFT JOIN refund_requests rf ON rf.submission_id = s.id ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY s.submitted_at DESC LIMIT 500`, a);
  const t = q.toLowerCase(); const list = data.filter((s) => !t || [s.submission_code, s.full_name, s.email].some((x: string) => x.toLowerCase().includes(t)));
  return (<div><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><h1 className="text-2xl font-bold">Purchase submissions ({list.length})</h1>
    <form className="flex flex-wrap gap-3"><input name="q" defaultValue={q} placeholder="Search…" className="input !w-52" aria-label="Search" />
      <select name="v" defaultValue={v} className="input !w-52" aria-label="Verification"><option value="" className="text-black">Any verification</option>{['pending', 'under_review', 'verified', 'rejected', 'additional_info_required'].map((s) => <option key={s} className="text-black">{s}</option>)}</select>
      <select name="r" defaultValue={r} className="input !w-44" aria-label="Refund"><option value="" className="text-black">Any refund</option>{['submitted', 'under_review', 'approved', 'processing', 'refunded', 'rejected', 'additional_info_required'].map((s) => <option key={s} className="text-black">{s}</option>)}</select><button className="btn-ghost">Filter</button></form></div>
    <div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[1100px] text-left text-sm"><thead className="bg-white/5 text-white/60"><tr>{['Submission', 'Student', 'Email', 'Institute', 'WhatsApp', 'Submitted', 'Files', 'Verification', 'Refund', ''].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
      <tbody>{list.map((s) => (<tr key={s.id} className={`border-t border-white/10 ${s.superseded ? 'opacity-50' : ''}`}><td className="p-3 font-mono">{s.submission_code}</td><td className="p-3">{s.full_name}</td><td className="p-3">{s.email}</td><td className="p-3">{s.institute}</td><td className="p-3">{s.whatsapp}</td><td className="p-3">{dt(s.submitted_at)}</td>
          <td className="space-x-2 p-3"><a className="underline" href={`/api/admin/files/${s.id}/invoice?download=1`}>Invoice</a><a className="underline" href={`/api/admin/files/${s.id}/screenshot?download=1`}>Screenshot</a></td><td className="p-3"><Badge s={s.verification_status} /></td><td className="p-3">{s.refund_status ? <Badge s={s.refund_status} /> : '—'}</td><td className="p-3"><Link href={`/admin/submissions/${s.id}`} className="underline">Review</Link></td></tr>))}
        {!list.length && <tr><td colSpan={10} className="p-6 text-center text-white/50">No submissions.</td></tr>}</tbody></table></div></div>);
}

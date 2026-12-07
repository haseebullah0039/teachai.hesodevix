import Link from 'next/link';
import { rows } from '@/lib/db';
import { offerState } from '@/lib/portal';
import { Badge, dt } from '@/components/ui';

export default async function Accounts({ searchParams }: { searchParams: Promise<{ q?: string; inst?: string; status?: string }> }) {
  const { q = '', inst = '', status = '' } = await searchParams; const w: string[] = []; const a: unknown[] = [];
  if (inst) { w.push('p.institute_id = ?'); a.push(inst); } if (status) { w.push('p.account_status = ?'); a.push(status); }
  const [data, insts] = await Promise.all([
    rows<any>(`SELECT p.id, p.full_name, p.email, p.whatsapp, p.account_status, p.created_at, i.name AS institute, sa.student_code, o.status AS offer_status, o.expires_at,
      (SELECT s.verification_status FROM purchase_submissions s WHERE s.user_id = p.id AND s.superseded = 0 LIMIT 1) AS sub_status
      FROM profiles p JOIN institutes i ON i.id = p.institute_id LEFT JOIN student_accounts sa ON sa.user_id = p.id LEFT JOIN hosting_offers o ON o.user_id = p.id ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY p.created_at DESC LIMIT 1000`, a),
    rows<any>('SELECT id, name FROM institutes ORDER BY sort_order')]);
  const t = q.toLowerCase(); const list = data.filter((r) => !t || [r.full_name, r.email, r.whatsapp, r.student_code ?? ''].some((v: string) => v.toLowerCase().includes(t)));
  return (<div><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><h1 className="text-2xl font-bold">Student accounts ({list.length})</h1><a href={`/admin/export?q=${encodeURIComponent(q)}`} className="btn-ghost !py-2">Export CSV</a>
    <form className="flex flex-wrap items-end gap-3"><input name="q" defaultValue={q} placeholder="Search name, email, ID…" className="input !w-60" aria-label="Search" />
      <select name="inst" defaultValue={inst} className="input !w-56" aria-label="Institute"><option value="" className="text-black">All institutes</option>{insts.map((i: any) => <option key={i.id} value={i.id} className="text-black">{i.name}</option>)}</select>
      <select name="status" defaultValue={status} className="input !w-40" aria-label="Status"><option value="" className="text-black">Any status</option>{['active', 'suspended', 'deactivated'].map((s) => <option key={s} className="text-black">{s}</option>)}</select><button className="btn-ghost">Filter</button></form></div>
    <div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="bg-white/5 text-white/60"><tr>{['Student ID', 'Name', 'Email', 'WhatsApp', 'Institute', 'Registered', 'Account', 'Offer', 'Submission', ''].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
      <tbody>{list.map((r) => (<tr key={r.id} className="border-t border-white/10"><td className="p-3 font-mono">{r.student_code}</td><td className="p-3">{r.full_name}</td><td className="p-3">{r.email}</td><td className="p-3">{r.whatsapp}</td><td className="p-3">{r.institute}</td><td className="p-3">{dt(r.created_at)}</td>
          <td className="p-3"><Badge s={r.account_status} /></td><td className="p-3"><Badge s={offerState({ status: r.offer_status, expires_at: r.expires_at })} /></td><td className="p-3">{r.sub_status ? <Badge s={r.sub_status} /> : <span className="text-white/40">none</span>}</td><td className="p-3"><Link href={`/admin/accounts/${r.id}`} className="underline">Manage</Link></td></tr>))}</tbody></table></div></div>);
}

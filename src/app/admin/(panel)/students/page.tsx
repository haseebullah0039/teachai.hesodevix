import { rows } from '@/lib/db';

export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string; from?: string; to?: string }> }) {
  const { q = '', from = '', to = '' } = await searchParams; const w: string[] = []; const a: unknown[] = [];
  if (from) { w.push('r.created_at >= ?'); a.push(new Date(from)); } if (to) { w.push('r.created_at < ?'); a.push(new Date(new Date(to).getTime() + 864e5)); }
  const data = await rows<any>(`SELECT r.reg_code, r.hosting_email, r.created_at, s.full_name, s.email, s.whatsapp FROM registrations r JOIN students s ON s.id=r.student_id ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY r.created_at DESC LIMIT 1000`, a);
  const t = q.toLowerCase(); const list = data.filter((r) => !t || [r.reg_code, r.hosting_email, r.full_name, r.email, r.whatsapp].some((v: string) => v.toLowerCase().includes(t)));
  const qs = new URLSearchParams({ q, from, to }).toString();
  return (<div><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><h1 className="text-2xl font-bold">Seminar registrations ({list.length})</h1>
    <form className="flex flex-wrap items-end gap-3"><input name="q" defaultValue={q} placeholder="Search name, email, ID…" className="input !w-64" aria-label="Search" />
      <input name="from" type="date" defaultValue={from} className="input !w-40" aria-label="From date" /><input name="to" type="date" defaultValue={to} className="input !w-40" aria-label="To date" />
      <button className="btn-ghost">Filter</button><a href={`/admin/export?${qs}`} className="btn-primary">Export CSV</a></form></div>
    <div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-white/5 text-white/60"><tr>{['Reg. ID', 'Name', 'Email', 'WhatsApp', 'Hosting email', 'Registered'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
      <tbody>{list.map((r) => <tr key={r.reg_code} className="border-t border-white/10"><td className="p-3 font-mono">{r.reg_code}</td><td className="p-3">{r.full_name}</td><td className="p-3">{r.email}</td><td className="p-3">{r.whatsapp}</td><td className="p-3">{r.hosting_email}</td><td className="p-3">{new Date(r.created_at).toLocaleString('en-GB')}</td></tr>)}</tbody></table></div></div>);
}

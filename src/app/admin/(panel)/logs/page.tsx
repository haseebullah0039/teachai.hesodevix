import { rows } from '@/lib/db';
import { dt } from '@/components/ui';
export default async function Logs() {
  const data = await rows<any>('SELECT * FROM admin_activity_logs ORDER BY id DESC LIMIT 300');
  return (<div><h1 className="mb-6 text-2xl font-bold">Admin activity log</h1><div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-white/5 text-white/60"><tr>{['When', 'Admin', 'Action', 'Target', 'Details'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
    <tbody>{data.map((l) => <tr key={l.id} className="border-t border-white/10 align-top"><td className="whitespace-nowrap p-3">{dt(l.created_at)}</td><td className="p-3">{l.admin_email}</td><td className="p-3 font-mono">{l.action}</td><td className="p-3">{l.target_type} {l.target_id}</td><td className="max-w-md truncate p-3 text-white/50">{typeof l.details === 'string' ? l.details : JSON.stringify(l.details)}</td></tr>)}</tbody></table></div></div>);
}

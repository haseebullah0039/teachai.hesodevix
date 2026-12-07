import Link from 'next/link';
import { rows } from '@/lib/db';
import { Badge, label } from '@/components/ui';
import ChatPanel from '@/components/ChatPanel';
import ChatRefresher from '@/components/ChatRefresher';
import ActionForm from '@/components/ActionForm';
import { setChatStatus } from '../../portal-actions';

export default async function AdminChat({ searchParams }: { searchParams: Promise<{ c?: string; q?: string; s?: string }> }) {
  const { c = '', q = '', s = '' } = await searchParams;
  const w: string[] = [];
  const a: unknown[] = [];
  if (s) { w.push('c.status = ?'); a.push(s); }
  const data = await rows<any>(
    `SELECT c.id, c.status, c.guest_name, c.guest_email, c.last_message_at, c.last_message_preview, c.assigned_to,
            p.full_name, p.email, i.name AS institute, sa.student_code
       FROM live_chat_conversations c
       LEFT JOIN profiles p ON p.id = c.user_id
       LEFT JOIN institutes i ON i.id = p.institute_id
       LEFT JOIN student_accounts sa ON sa.user_id = c.user_id
       ${w.length ? 'WHERE ' + w.join(' AND ') : ''}
      ORDER BY c.last_message_at DESC LIMIT 200`, a);
  const t = q.toLowerCase();
  const list = data.filter((r) => !t || [r.full_name ?? r.guest_name ?? '', r.email ?? r.guest_email ?? '', r.last_message_preview ?? ''].some((x: string) => x.toLowerCase().includes(t)));
  const sel = list.find((r) => r.id === c);
  const who = (r: any) => r.full_name ?? `${r.guest_name ?? 'Guest'} (guest)`;
  return (
    <div>
      <ChatRefresher />
      <h1 className="mb-4 text-2xl font-bold">Live chat management</h1>
      <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
        <aside>
          <form className="mb-3 flex gap-2">
            <input name="q" defaultValue={q} placeholder="Search…" className="input !py-2" aria-label="Search" />
            <select name="s" defaultValue={s} className="input !w-32 !py-2" aria-label="Status">
              <option value="" className="text-black">All</option>
              {['open', 'closed', 'resolved'].map((x) => <option key={x} className="text-black">{x}</option>)}
            </select>
            <button className="btn-ghost !px-3">Go</button>
          </form>
          <ul className="max-h-[70vh] space-y-2 overflow-y-auto">
            {list.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/chat?c=${r.id}`} className={`block rounded-xl border p-3 text-sm ${r.id === c ? 'border-brand-hiso bg-white/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/5'}`}>
                  <div className="flex items-center justify-between gap-2"><strong className="truncate">{who(r)}</strong><Badge s={r.status} /></div>
                  <div className="truncate text-xs text-white/50">{r.email ?? r.guest_email ?? ''}</div>
                  <div className="mt-1 truncate text-white/70">{r.last_message_preview}</div>
                  <div className="mt-1 text-[10px] text-white/40">{new Date(r.last_message_at).toLocaleString('en-GB')}</div>
                </Link>
              </li>
            ))}
            {!list.length && <li className="p-4 text-sm text-white/50">No conversations.</li>}
          </ul>
        </aside>
        <section>
          {sel ? (
            <div className="space-y-3">
              <div className="card !p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold">{who(sel)}</div>
                    <div className="text-sm text-white/60">{sel.full_name ? `${sel.student_code} · ${sel.email} · ${sel.institute}` : sel.guest_email ?? 'Guest'}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['open', 'resolved', 'closed'] as const).filter((x) => x !== sel.status).map((x) => (
                      <ActionForm key={x} action={setChatStatus} submitLabel={x === 'open' ? 'Reopen' : x === 'resolved' ? 'Mark resolved' : 'Close'} className="inline">
                        <input type="hidden" name="id" value={sel.id} /><input type="hidden" name="status" value={x} />
                      </ActionForm>
                    ))}
                    {sel.assigned_to
                      ? <span className="self-center text-xs text-white/50">Assigned</span>
                      : <ActionForm action={setChatStatus} submitLabel="Assign to me" className="inline"><input type="hidden" name="id" value={sel.id} /><input type="hidden" name="status" value={sel.status} /><input type="hidden" name="assign" value="me" /></ActionForm>}
                  </div>
                </div>
                <p className="mt-2 text-xs text-white/40">Status: {label(sel.status)}</p>
              </div>
              <ChatPanel mode="admin" conversationId={sel.id} className="h-[32rem]" />
            </div>
          ) : <p className="card text-white/50">Select a conversation.</p>}
        </section>
      </div>
    </div>
  );
}

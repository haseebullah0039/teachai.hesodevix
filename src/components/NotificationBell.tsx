'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

type N = { id: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string };
export default function NotificationBell({ audience }: { audience: 'student' | 'admin' }) {
  const [items, setItems] = useState<N[]>([]); const [open, setOpen] = useState(false);
  useEffect(() => {
    let live = true; const load = async () => { const r = await fetch(`/api/portal/notifications?audience=${audience}`, { cache: 'no-store' }); if (r.ok && live) setItems((await r.json()).items); };
    load(); const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 8000); return () => { live = false; clearInterval(t); };
  }, [audience]);
  const unread = items.filter((i) => !i.read_at).length;
  async function toggle() { setOpen((o) => !o); if (!open && unread) { await fetch(`/api/portal/notifications?audience=${audience}`, { method: 'POST' }); setItems((x) => x.map((i) => ({ ...i, read_at: i.read_at ?? new Date().toISOString() }))); } }
  return (<div className="relative"><button onClick={toggle} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open} className="relative rounded-full border border-white/15 p-2 hover:bg-white/10">🔔{unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1.5 text-[10px] font-bold">{unread}</span>}</button>
    {open && <div className="absolute right-0 z-50 mt-2 max-h-96 w-80 overflow-auto rounded-xl border border-white/10 bg-brand-panel p-2 shadow-2xl">
      {items.length === 0 && <p className="p-3 text-sm text-white/50">No notifications yet.</p>}
      {items.map((n) => { const body = <><div className="text-sm font-semibold">{n.title}</div>{n.body && <div className="text-xs text-white/60">{n.body}</div>}<div className="mt-1 text-[10px] text-white/40">{new Date(n.created_at).toLocaleString('en-GB')}</div></>;
        return n.link ? <Link key={n.id} href={n.link} onClick={() => setOpen(false)} className="block rounded-lg p-3 hover:bg-white/5">{body}</Link> : <div key={n.id} className="p-3">{body}</div>; })}</div>}</div>);
}

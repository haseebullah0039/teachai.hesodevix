'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

type Msg = { id: number; sender_role: 'student' | 'guest' | 'admin'; body: string; created_at: string };
/** Live chat over Server-Sent Events (messages arrive ~1s after they are sent). Modes: student (own thread), admin (given conversation), guest (secret token). */
export default function ChatPanel({ mode, conversationId, className = 'h-[28rem]' }: { mode: 'student' | 'guest' | 'admin'; conversationId?: string; className?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('open'); const [token, setToken] = useState<string | null>(null); const [guestName, setGuestName] = useState(''); const end = useRef<HTMLDivElement>(null);
  const merge = useCallback((r: Msg) => setMsgs((cur) => (cur.some((x) => x.id === r.id) ? cur : [...cur, r].sort((a, b) => a.id - b.id))), []);
  useEffect(() => { if (mode === 'guest') setToken(localStorage.getItem('chatGuestToken') ?? ''); }, [mode]);
  useEffect(() => { setMsgs([]); }, [conversationId]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs.length]);
  useEffect(() => {
    if (mode === 'guest' && !token) return;
    const qs = mode === 'admin' ? `mode=admin&c=${conversationId}` : mode === 'guest' ? `mode=guest&token=${token}` : 'mode=student';
    const es = new EventSource(`/api/chat/stream?${qs}`);
    es.onmessage = (e) => merge(JSON.parse(e.data));
    es.addEventListener('meta', (e) => setStatus(JSON.parse((e as MessageEvent).data).status));
    return () => es.close();
  }, [mode, conversationId, token, merge]);

  async function send(e: React.FormEvent) {
    e.preventDefault(); const body = text.trim(); if (!body) return; setBusy(true); setErr('');
    const r = await fetch('/api/chat/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body, conversationId: mode === 'admin' ? conversationId : undefined, guestToken: token || undefined, guestName: mode === 'guest' && !token ? guestName : undefined }) });
    const j = await r.json().catch(() => ({})); setBusy(false);
    if (!r.ok) return setErr(j.error ?? 'Could not send.');
    setText(''); if (j.guestToken) { localStorage.setItem('chatGuestToken', j.guestToken); setToken(j.guestToken); }
  }
  return (<div className={`flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] ${className}`}>
    {status !== 'open' && mode !== 'admin' && <p className="border-b border-white/10 bg-white/5 px-4 py-2 text-xs text-white/60">This conversation is {status}. Sending a message will reopen it.</p>}
    <div className="flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite">
      {msgs.length === 0 && <p className="py-10 text-center text-sm text-white/50">{mode === 'admin' ? 'No messages yet.' : 'Hi! Ask us anything about the seminar or your hosting purchase.'}</p>}
      {msgs.map((m) => { const own = m.sender_role === mode; return (<div key={m.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm ${own ? 'grad-bg text-white' : 'bg-white/10'}`}>{m.body}<div className="mt-1 text-[10px] opacity-60">{m.sender_role === 'admin' && mode !== 'admin' ? 'Support · ' : ''}{new Date(m.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</div></div></div>); })}
      <div ref={end} /></div>
    <form onSubmit={send} className="border-t border-white/10 p-3">
      {mode === 'guest' && !token && <input value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your name" required minLength={2} maxLength={80} className="input mb-2 !py-2" aria-label="Your name" />}
      {err && <p className="err mb-2" role="alert">{err}</p>}
      <div className="flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Type your message…" className="input !py-2" aria-label="Message" /><button className="btn-primary !px-5 !py-2" disabled={busy || !text.trim()}>Send</button></div></form></div>);
}

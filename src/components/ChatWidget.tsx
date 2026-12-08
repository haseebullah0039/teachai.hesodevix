'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ChatPanel from './ChatPanel';
import WhatsAppButton, { tipClass as tip } from './WhatsAppButton';


/** Floating action dock (bottom-right): Live Support chat + WhatsApp. Signed-in students chat as themselves; guests only if the admin enabled guest chat. */
export default function ChatWidget({ guestEnabled, signedIn, whatsapp }: { guestEnabled: boolean; signedIn: boolean; whatsapp?: string }) {
  const [open, setOpen] = useState(false); const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open]);
  return (<>
    {open && mounted && <div className="fixed bottom-[11.5rem] right-4 z-50 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/15 bg-brand-ink shadow-2xl lg:bottom-44 lg:right-5" role="dialog" aria-label="Live Support">
      <div className="grad-bg flex items-center justify-between px-4 py-3"><div className="flex items-center gap-3"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-300" /></span><div><div className="font-semibold leading-tight">Live Support</div><div className="text-[11px] text-white/80">We usually reply within minutes</div></div></div>
        <button onClick={() => setOpen(false)} aria-label="Close live support" className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/20">✕</button></div>
      {signedIn ? <ChatPanel mode="student" className="h-80 !rounded-t-none !border-0" />
        : guestEnabled ? <ChatPanel mode="guest" className="h-80 !rounded-t-none !border-0" />
        : <div className="p-6 text-center"><p className="text-sm text-white/70">Please sign in with your student account to chat with our support team.</p><Link href="/auth/login" className="btn-primary mt-4 !py-2">Sign in</Link></div>}</div>}
    <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-3 lg:bottom-5 lg:right-5">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Live Support" className="group relative flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl shadow-brand-teach/40 ring-1 ring-white/20 transition duration-200 grad-bg hover:scale-110 active:scale-95">
        <span className={tip}>Live Support</span>
        {open ? <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          : <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 14v-2a8 8 0 0116 0v2" /><rect x="2.5" y="13" width="4" height="6" rx="1.6" /><rect x="17.5" y="13" width="4" height="6" rx="1.6" /><path d="M19.5 19v.5a2.5 2.5 0 01-2.5 2.5h-3" /></svg>}
        {!open && <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" /><span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-brand-ink bg-emerald-400" /></span>}
      </button>
      {whatsapp && <WhatsAppButton number={whatsapp} />}
    </div></>);
}

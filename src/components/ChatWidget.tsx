'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ChatPanel from './ChatPanel';

const WA_PATH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';
const tip = 'pointer-events-none absolute right-full mr-3 hidden translate-x-2 whitespace-nowrap rounded-lg border border-white/10 bg-brand-panel px-3 py-1.5 text-sm font-semibold text-white opacity-0 shadow-xl transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 lg:block';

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
      {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl shadow-[#25D366]/40 ring-1 ring-white/20 transition duration-200 hover:scale-110 hover:bg-[#1ebe5a] active:scale-95">
        <span className={tip}>Chat on WhatsApp</span>
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden><path d={WA_PATH} /></svg></a>}
    </div></>);
}

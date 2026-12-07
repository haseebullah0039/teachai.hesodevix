'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ChatPanel from './ChatPanel';

/** Floating "Chat with Support". Signed-in students chat as themselves; guests only if the admin enabled guest chat. */
export default function ChatWidget({ guestEnabled, signedIn }: { guestEnabled: boolean; signedIn: boolean }) {
  const [open, setOpen] = useState(false); const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (<>
    {open && mounted && <div className="fixed bottom-24 left-5 z-50 w-[22rem] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-white/15 bg-brand-ink shadow-2xl" role="dialog" aria-label="Chat with Support">
      <div className="grad-bg flex items-center justify-between rounded-t-2xl px-4 py-3 font-semibold"><span>Chat with Support</span><button onClick={() => setOpen(false)} aria-label="Close chat">✕</button></div>
      {signedIn ? <ChatPanel mode="student" className="h-80 !rounded-t-none !border-0" />
        : guestEnabled ? <ChatPanel mode="guest" className="h-80 !rounded-t-none !border-0" />
        : <div className="p-6 text-center"><p className="text-sm text-white/70">Please sign in with your student account to chat with our support team.</p><Link href="/auth/login" className="btn-primary mt-4 !py-2">Sign in</Link></div>}</div>}
    <button onClick={() => setOpen((o) => !o)} className="fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-full px-5 py-3 font-semibold text-white shadow-xl grad-bg hover:brightness-110" aria-expanded={open}>💬 <span className="hidden sm:inline">Chat with Support</span></button></>);
}

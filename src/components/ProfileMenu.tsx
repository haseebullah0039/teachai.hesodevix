'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export default function ProfileMenu({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const item = 'block rounded-lg px-4 py-2 text-sm hover:bg-white/10';
  return (<div ref={ref} className="relative"><button onClick={() => setOpen((o) => !o)} aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 hover:bg-white/10">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" strokeLinecap="round" /></svg></button>
    {open && <div role="menu" className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-white/10 bg-brand-panel p-2 shadow-2xl">
      {email && <div className="truncate px-4 py-2 text-xs text-white/50">{email}</div>}
      {!email && <><Link role="menuitem" href="/auth/login" className={item}>Sign In</Link><Link role="menuitem" href="/auth/signup" className={item}>Create Account</Link></>}
      <Link role="menuitem" href="/dashboard" className={item}>My Account</Link></div>}</div>);
}

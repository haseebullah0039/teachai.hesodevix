'use client';
import { useState } from 'react';
import Link from 'next/link';
import AuthShell from '@/components/AuthShell';

export default function Forgot() {
  const [sent, setSent] = useState<{ devLink?: string } | null>(null); const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true);
    const r = await fetch('/api/auth/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: new FormData(e.currentTarget).get('email') }) });
    setSent(await r.json().catch(() => ({}))); setBusy(false);   // same message whether or not the account exists
  }
  return (<AuthShell title="Reset password" subtitle="We'll email you a reset link.">{sent
    ? <div role="status"><p className="text-white/80">If an account exists for that email, a reset link is on its way. It works once and expires in 1 hour.</p>{sent.devLink && <p className="mt-3 break-all rounded-lg border border-amber-400/50 bg-amber-400/10 p-3 text-xs text-amber-200">DEV ONLY: <a className="underline" href={sent.devLink}>{sent.devLink}</a></p>}</div>
    : <form onSubmit={go} className="space-y-4"><div><label className="label" htmlFor="email">Email Address</label><input id="email" name="email" type="email" required className="input" /></div><button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button></form>}
    <p className="mt-5 text-center text-sm"><Link href="/auth/login" className="underline">Back to sign in</Link></p></AuthShell>);
}

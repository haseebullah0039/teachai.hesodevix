'use client';
import Link from 'next/link';
import { useState } from 'react';

export default function LoginForm({ next, admin }: { next?: string; admin?: boolean }) {
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [unverified, setUnverified] = useState(''); const [info, setInfo] = useState('');
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr(''); setInfo(''); setUnverified('');
    const f = new FormData(e.currentTarget); const email = String(f.get('email')).trim();
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: f.get('password'), remember: f.get('remember') === 'on' }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? 'Sign-in failed.'); if (j.unverified) setUnverified(email); setBusy(false); return; }
    if (admin && !j.isAdmin) { await fetch('/api/auth/logout', { method: 'POST' }); setErr('This account is not an administrator.'); setBusy(false); return; }
    window.location.href = admin ? '/admin' : next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
  }
  async function resend() { const r = await fetch('/api/auth/resend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: unverified }) }); const j = await r.json(); setInfo('If that account exists and is unverified, a new link was sent.' + (j.devLink ? ' DEV link: ' + j.devLink : '')); }
  return (<form onSubmit={go} className="space-y-4">
    <div><label className="label" htmlFor="email">Email Address</label><input id="email" name="email" type="email" required autoComplete="username" className="input" /></div>
    <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="input" /></div>
    <div className="flex items-center justify-between text-sm"><label className="flex items-center gap-2"><input type="checkbox" name="remember" defaultChecked /> Remember me</label>{!admin && <Link href="/auth/forgot" className="underline">Forgot password?</Link>}</div>
    {err && <p className="err" role="alert">{err}</p>}
    {unverified && <button type="button" onClick={resend} className="text-sm underline">Resend verification email</button>}
    {info && <p className="break-all text-xs text-emerald-300" role="status">{info}</p>}
    <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
    {!admin && <p className="text-center text-sm text-white/60">New student? <Link href="/auth/signup" className="underline">Create an account</Link></p>}</form>);
}

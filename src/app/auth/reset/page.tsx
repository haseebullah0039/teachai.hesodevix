'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AuthShell from '@/components/AuthShell';

function Form() {
  const token = useSearchParams().get('token') ?? ''; const [err, setErr] = useState('');
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr('');
    const f = new FormData(e.currentTarget); const p = String(f.get('password'));
    if (p !== f.get('confirm')) return setErr('Passwords do not match');
    const r = await fetch('/api/auth/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, password: p }) });
    const j = await r.json().catch(() => ({})); if (r.ok) window.location.href = '/auth/login?reset=1'; else setErr(j.error ?? 'Could not reset password.');
  }
  if (!token) return <p className="err">This reset link is missing its token. Request a new one.</p>;
  return (<form onSubmit={go} className="space-y-4">
    <div><label className="label" htmlFor="password">New password</label><input id="password" name="password" type="password" required autoComplete="new-password" className="input" /></div>
    <div><label className="label" htmlFor="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" required autoComplete="new-password" className="input" /></div>
    {err && <p className="err" role="alert">{err}</p>}<button className="btn-primary w-full">Update password</button></form>);
}
export default function Reset() { return <AuthShell title="Choose a new password"><Suspense><Form /></Suspense></AuthShell>; }

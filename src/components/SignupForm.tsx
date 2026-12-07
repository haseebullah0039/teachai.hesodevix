'use client';
import Link from 'next/link';
import { useState } from 'react';

export default function SignupForm({ institutes, open }: { institutes: { id: string; name: string }[]; open: boolean }) {
  const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const [done, setDone] = useState<{ email: string; devLink?: string; mailFailed?: boolean } | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErrs({});
    const f = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setDone({ email: String(f.email), devLink: j.devLink, mailFailed: j.mailFailed }); else setErrs(j.errors ?? { form: j.error ?? `The server could not process your request (error ${r.status}). Please try again in a minute.` });
    } catch { setErrs({ form: 'Network error. Please try again.' }); }
    setBusy(false);
  }
  if (!open) return <p className="text-center text-white/70">Account creation is currently closed. Please check back later.</p>;
  if (done) return (<div className="text-center" role="status"><div className="text-5xl">📧</div><h2 className="mt-3 text-xl font-bold">Verify your email</h2>
    <p className="mt-2 text-white/70">{done.mailFailed ? <>Your account was created but we could not send the email. Sign in and choose “Resend verification email”.</> : <>We sent a verification link to <strong>{done.email}</strong>. Open it to activate your account, then sign in.</>}</p>
    {done.devLink && <p className="mt-4 break-all rounded-lg border border-amber-400/50 bg-amber-400/10 p-3 text-left text-xs text-amber-200"><strong>DEV ONLY (no SMTP configured):</strong> <a className="underline" href={done.devLink}>{done.devLink}</a></p>}
    <Link href="/auth/login" className="btn-primary mt-6">Go to sign in</Link></div>);
  const E = ({ k }: { k: string }) => errs[k] ? <p className="err" role="alert">{errs[k]}</p> : null;
  const F = (id: string, label: string, type = 'text', ph?: string, ac?: string) => <div><label className="label" htmlFor={id}>{label}</label><input id={id} name={id} type={type} placeholder={ph} autoComplete={ac} required className="input" /><E k={id} /></div>;
  return (<form onSubmit={submit} className="space-y-4" noValidate>
    <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
    {F('fullName', 'Full Name', 'text', 'Your full name', 'name')}{F('email', 'Email Address', 'email', 'you@example.com', 'email')}{F('whatsapp', 'WhatsApp Number', 'tel', '03001234567', 'tel')}
    <div><label className="label" htmlFor="hostingEmail">Email you will use to buy hosting</label><input id="hostingEmail" name="hostingEmail" type="email" placeholder="the email for your Hosting.com purchase" autoComplete="off" required className="input" /><E k="hostingEmail" />
      <p className="mt-1.5 text-xs text-amber-200/90">⚠ Use this exact email when you buy the plan on Hosting.com. We match your purchase to your account with it. It can be the same as your login email.</p></div>
    <div><label className="label" htmlFor="instituteId">Institute</label><select id="instituteId" name="instituteId" required className="input" defaultValue=""><option value="" disabled className="text-black">Select your institute…</option>{institutes.map((i) => <option key={i.id} value={i.id} className="text-black">{i.name}</option>)}</select><E k="instituteId" /></div>
    {F('password', 'Password', 'password', '8+ characters, letters and numbers', 'new-password')}{F('confirmPassword', 'Confirm Password', 'password', undefined, 'new-password')}
    {errs.form && <p className="err" role="alert">{errs.form}</p>}
    <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create Account'}</button>
    <p className="text-center text-sm text-white/60">Already have an account? <Link href="/auth/login" className="underline">Sign in</Link></p></form>);
}

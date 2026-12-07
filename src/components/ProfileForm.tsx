'use client';
import { useState } from 'react';
export default function ProfileForm({ name, whatsapp, hostingEmail, locked }: { name: string; whatsapp: string; hostingEmail: string; locked: boolean }) {
  const [msg, setMsg] = useState(''); const [ok, setOk] = useState(true);
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const r = await fetch('/api/portal/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName: f.get('fullName'), whatsapp: f.get('whatsapp'), hostingEmail: f.get('hostingEmail') }) });
    const j = await r.json(); setOk(r.ok); setMsg(r.ok ? 'Profile updated ✓' : j.error);
  }
  return (<form onSubmit={go} className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="fullName">Full name</label><input id="fullName" name="fullName" defaultValue={name} className="input" required /></div>
    <div><label className="label" htmlFor="whatsapp">WhatsApp number</label><input id="whatsapp" name="whatsapp" defaultValue={whatsapp} className="input" required /></div>
    <div className="sm:col-span-2"><label className="label" htmlFor="hostingEmail">Hosting purchase email</label><input id="hostingEmail" name="hostingEmail" type="email" defaultValue={hostingEmail} className="input" required readOnly={locked} />{locked && <p className="mt-1 text-xs text-white/50">Locked after you submit your purchase. Contact support to change it.</p>}</div>
    <div className="sm:col-span-2 flex items-center gap-4"><button className="btn-primary !py-2">Save changes</button><span className={ok ? 'text-emerald-300' : 'text-red-400'} role="status">{msg}</span></div></form>);
}

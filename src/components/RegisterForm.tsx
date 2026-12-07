'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Errs = Record<string, string>;
export default function RegisterForm({ open, note }: { open: boolean; note?: string | null }) {
  const router = useRouter();
  const [errs, setErrs] = useState<Errs>({});
  const [busy, setBusy] = useState(false);
  const [sameAsEmail, setSame] = useState(false);
  const [email, setEmail] = useState('');
  const [hosting, setHosting] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErrs({});
    const f = new FormData(e.currentTarget);
    const body = { fullName: f.get('fullName'), email: f.get('email'), whatsapp: f.get('whatsapp'), hostingEmail: f.get('hostingEmail'),
      confirmSameEmail: f.get('confirmSameEmail') === 'on', privacyConsent: f.get('privacyConsent') === 'on', website: f.get('website') };
    try {
      const r = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (r.ok && j.registration) {
        sessionStorage.setItem('registration', JSON.stringify(j.registration));
        localStorage.setItem('regCode', j.registration.regCode);
        router.push('/registered');
      } else setErrs(j.errors ?? { form: j.error ?? 'Something went wrong. Please try again.' });
    } catch { setErrs({ form: 'Network error. Please try again.' }); }
    setBusy(false);
  }
  if (!open) return <div className="card text-center"><h3 className="text-xl font-bold">Registration is currently closed</h3><p className="mt-2 text-white/70">{note || 'Please check back later.'}</p></div>;

  const F = ({ id, label, type = 'text', ph, ac, val, set }: any) => (
    <div><label htmlFor={id} className="label">{label}</label>
      <input id={id} name={id} type={type} placeholder={ph} autoComplete={ac} required className="input" aria-invalid={!!errs[id]} aria-describedby={errs[id] ? id + '-e' : undefined}
        {...(set ? { value: val, onChange: (e: any) => set(e.target.value) } : {})} />
      {errs[id] && <p id={id + '-e'} className="err" role="alert">{errs[id]}</p>}</div>);
  return (
    <form onSubmit={submit} className="card space-y-5" noValidate>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <F id="fullName" label="Student Full Name" ac="name" ph="Your full name" />
      <F id="email" label="Student Email Address" type="email" ac="email" ph="you@example.com" val={email} set={(v: string) => { setEmail(v); if (sameAsEmail) setHosting(v); }} />
      <F id="whatsapp" label="WhatsApp Number (with country code)" type="tel" ac="tel" ph="+923001234567" />
      <div>
        <F id="hostingEmail" label="Hosting Purchase Email Address" type="email" ph="Email you will use at checkout" val={hosting} set={setHosting} />
        <label className="mt-2 flex items-center gap-2 text-sm text-white/70"><input type="checkbox" checked={sameAsEmail} onChange={(e) => { setSame(e.target.checked); if (e.target.checked) setHosting(email); }} /> Same as my student email</label>
      </div>
      <div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="confirmSameEmail" className="mt-1" required /><span>I confirm that I will use this same email address when purchasing my hosting or domain package.</span></label>
        {errs.confirmSameEmail && <p className="err">{errs.confirmSameEmail}</p>}
      </div>
      <div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="privacyConsent" className="mt-1" required /><span>I agree to the collection and use of my information for seminar registration, purchase verification, and related communication. <a href="/privacy" className="underline">Privacy Policy</a></span></label>
        {errs.privacyConsent && <p className="err">{errs.privacyConsent}</p>}
      </div>
      {errs.form && <p className="err" role="alert">{errs.form}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Submitting…' : 'Complete My Registration'}</button>
    </form>);
}

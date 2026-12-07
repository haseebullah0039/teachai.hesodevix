'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

type Reg = { regCode: string; fullName: string; email: string; hostingEmail: string };
/** Details come from this browser's sessionStorage only — there is no public lookup of student data. */
export default function Registered() {
  const [r, setR] = useState<Reg | null | undefined>(undefined);
  useEffect(() => { const v = sessionStorage.getItem('registration'); setR(v ? JSON.parse(v) : null); }, []);
  if (r === undefined) return null;
  if (!r) return <main className="section text-center"><p>No registration found in this browser.</p><Link href="/#register" className="btn-primary mt-6">Go to registration</Link></main>;
  return (
    <main className="section max-w-2xl">
      <div className="card text-center"><div className="text-5xl">🎉</div>
        <h1 className="mt-4 text-2xl font-extrabold">Congratulations! Your seminar registration has been submitted successfully.</h1>
        <dl className="mt-8 space-y-3 text-left">
          {[['Student name', r.fullName], ['Registration ID', r.regCode], ['Registered email', r.email], ['Hosting purchase email', r.hostingEmail]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-white/10 pb-2"><dt className="text-white/60">{k}</dt><dd className="font-semibold">{v}</dd></div>))}
        </dl>
        <p className="mt-4 text-sm text-amber-200">Save your Registration ID — you will need it to verify your purchase.</p>
        <h2 className="mt-8 text-left text-lg font-bold">Next steps</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-left text-white/70"><li>Watch for seminar updates on WhatsApp and email.</li><li>Open the hosting section and copy your coupon code.</li><li>Purchase using <strong>{r.hostingEmail}</strong>.</li><li>Submit the Purchase Verification form.</li></ol>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/#hosting" className="btn-primary">Get Hosting</Link><Link href="/#about" className="btn-ghost">Seminar details</Link></div>
      </div></main>);
}

'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const MAX = 10 * 1024 * 1024;
function FilePick({ id, label, accept, kind, file, setFile, err }: { id: string; label: string; accept: string; kind: 'pdf' | 'image'; file: File | null; setFile: (f: File | null) => void; err?: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => { if (!file) return setUrl(''); const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  return (<div><label className="label" htmlFor={id}>{label}</label>
    <input id={id} type="file" accept={accept} className="input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
    {file && <div className="mt-2 rounded-xl border border-white/10 bg-white/5 p-3 text-sm"><div className="flex items-center justify-between gap-3"><span className="truncate">📎 {file.name} · {(file.size / 1048576).toFixed(2)} MB</span><span className="flex gap-3 whitespace-nowrap"><a href={url} target="_blank" rel="noopener noreferrer" className="underline">Preview</a><button type="button" className="text-red-300 underline" onClick={() => setFile(null)}>Replace</button></span></div>
      {kind === 'image' && url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={url} alt="Screenshot preview" className="mt-3 max-h-56 rounded-lg" />}</div>}
    {err && <p className="err" role="alert">{err}</p>}</div>);
}
export default function SubmitForm({ student }: { student: { name: string; email: string; whatsapp: string; institute: string; code: string }; providerPlan: string }) {
  const router = useRouter();
  const [inv, setInv] = useState<File | null>(null); const [shot, setShot] = useState<File | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({}); const [step, setStep] = useState<string>(''); const [pct, setPct] = useState(0); const [done, setDone] = useState('');
  const busy = !!step;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const ne: Record<string, string> = {};
    if (!inv) ne.inv = 'Upload your invoice (PDF)'; else if (inv.type !== 'application/pdf' && !/\.pdf$/i.test(inv.name)) ne.inv = 'Invoice must be a PDF'; else if (inv.size > MAX) ne.inv = 'Maximum size is 10 MB';
    if (!shot) ne.shot = 'Upload your order screenshot'; else if (!['image/jpeg', 'image/png', 'image/webp'].includes(shot.type)) ne.shot = 'Use JPG, PNG or WebP'; else if (shot.size > MAX) ne.shot = 'Maximum size is 10 MB';
    if (f.get('confirmed') !== 'on') ne.confirmed = 'Please confirm the declaration';
    setErrs(ne); if (Object.keys(ne).length) return;
    const fd = new FormData(); fd.append('invoice', inv!); fd.append('screenshot', shot!); fd.append('note', String(f.get('note') ?? '')); fd.append('confirmed', 'true');
    setStep('Uploading…'); setPct(1);
    // XHR (not fetch) so we get REAL upload progress.
    await new Promise<void>((resolve) => {
      const x = new XMLHttpRequest(); x.open('POST', '/api/portal/submit');
      x.upload.onprogress = (ev) => { if (ev.lengthComputable) { setPct(Math.min(95, Math.round((ev.loaded / ev.total) * 95))); setStep(ev.loaded >= ev.total ? 'Verifying files and saving…' : 'Uploading…'); } };
      x.onload = () => { let j: any = {}; try { j = JSON.parse(x.responseText); } catch {} if (x.status >= 200 && x.status < 300) { setPct(100); setDone(j.submissionCode); router.refresh(); } else setErrs({ form: j.error ?? 'Upload failed. Please try again.' }); resolve(); };
      x.onerror = () => { setErrs({ form: 'Network error. Please try again.' }); resolve(); };
      x.send(fd);
    });
    setStep(''); setPct(0);
  }
  if (done) return (<div className="card text-center" role="status"><div className="text-5xl">✅</div><p className="mt-3 text-lg font-semibold">Your purchase documents have been submitted successfully. Your submission is now under review.</p><p className="mt-2">Submission ID: <span className="font-mono font-bold">{done}</span></p></div>);
  return (<form onSubmit={submit} className="space-y-6" noValidate>
    <section className="card"><h2 className="mb-4 font-semibold">Student information <span className="text-xs font-normal text-white/50">(from your account)</span></h2>
      <dl className="grid gap-4 sm:grid-cols-2">{[['Full name', student.name], ['Registered email', student.email], ['WhatsApp', student.whatsapp], ['Institute', student.institute], ['Student ID', student.code]].map(([k, v]) => <div key={k}><dt className="text-xs uppercase text-white/50">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></section>
    <section className="card space-y-5"><h2 className="font-semibold">Attachments</h2>
      <FilePick id="inv" label="Upload Hosting.com Purchase Invoice (PDF, max 10 MB)" accept="application/pdf" kind="pdf" file={inv} setFile={setInv} err={errs.inv} />
      <FilePick id="shot" label="Upload Order Completion Screenshot (JPG, PNG or WebP, max 10 MB)" accept="image/jpeg,image/png,image/webp" kind="image" file={shot} setFile={setShot} err={errs.shot} />
      <div><label className="label" htmlFor="note">Additional Message (Optional)</label><textarea id="note" name="note" rows={3} maxLength={1000} className="input" /></div></section>
    <label className="card flex items-start gap-3 text-sm"><input type="checkbox" name="confirmed" className="mt-1" /><span>I confirm that I purchased the Hosting.com Starter Plan using my registered email address and the provided referral link and coupon code.{errs.confirmed && <span className="err block">{errs.confirmed}</span>}</span></label>
    {busy && <div role="status"><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="grad-bg h-full transition-all" style={{ width: `${pct}%` }} /></div><p className="mt-2 text-sm text-white/70">{step}</p></div>}
    {errs.form && <p className="err" role="alert">{errs.form}</p>}
    <button className="btn-primary w-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit Purchase for Verification'}</button></form>);
}

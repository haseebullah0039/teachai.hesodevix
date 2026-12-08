'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const MAX = 10 * 1024 * 1024;
const failText = (st: number) => st === 413 ? 'The server rejected the upload because it is too large (error 413). Try a smaller invoice PDF or screenshot, or contact support.'
  : st === 502 || st === 503 || st === 504 ? `The server is busy or restarting (error ${st}). Please wait a minute and try again.`
  : `Upload failed (error ${st || 'no response'}). Please try again, or contact contact@hesodevixstudio.com if it keeps happening.`;
/** Phone screenshots are often 4–10 MB. Downscale big images in the browser (max 2200px, JPEG) so the upload is fast and never hits a host's size limit. */
async function shrinkImage(f: File): Promise<File> {
  if (f.size < 1.5 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(f.type)) return f;
  try {
    const bmp = await createImageBitmap(f); const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d'); if (!g) return f; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return blob && blob.size < f.size ? new File([blob], f.name.replace(/\.[a-z0-9]+$/i, '') + '.jpg', { type: 'image/jpeg' }) : f;
  } catch { return f; }
}
function FilePick({ id, label, accept, kind, file, setFile, err }: { id: string; label: string; accept: string; kind: 'pdf' | 'image'; file: File | null; setFile: (f: File | null) => void; err?: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => { if (!file) return setUrl(''); const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  return (<div><label className="label" htmlFor={id}>{label}</label>
    <input id={id} type="file" accept={accept} className="input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
    {file && <div className="mt-2 rounded-xl border border-white/10 bg-white/5 p-3 text-sm"><div className="flex items-center justify-between gap-3"><span className="truncate">📎 {file.name} · {(file.size / 1048576).toFixed(2)} MB</span><span className="flex gap-3 whitespace-nowrap"><a href={url} target="_blank" rel="noopener noreferrer" className="underline">Preview</a><button type="button" className="text-red-300 underline" onClick={() => setFile(null)}>Replace</button></span></div>
      {kind === 'image' && url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={url} alt="Screenshot preview" className="mt-3 max-h-56 rounded-lg" />}</div>}
    {err && <p className="err" role="alert">{err}</p>}</div>);
}
export default function SubmitForm({ student }: { student: { name: string; email: string; hostingEmail: string; whatsapp: string; institute: string; code: string }; providerPlan: string }) {
  const router = useRouter();
  const [inv, setInv] = useState<File | null>(null); const [shot, setShot] = useState<File | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({}); const [step, setStep] = useState<string>(''); const [pct, setPct] = useState(0); const [done, setDone] = useState(''); const [method, setMethod] = useState<'easypaisa' | 'jazzcash' | 'bank'>('easypaisa');
  const busy = !!step;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const ne: Record<string, string> = {};
    const shotUse = shot ? await shrinkImage(shot) : null;   // shrink big phone photos first, then check the 10 MB limit
    if (!inv) ne.inv = 'Upload your invoice (PDF)'; else if (inv.type !== 'application/pdf' && !/\.pdf$/i.test(inv.name)) ne.inv = 'Invoice must be a PDF'; else if (inv.size > MAX) ne.inv = 'Maximum size is 10 MB';
    if (!shotUse) ne.shot = 'Upload your order screenshot'; else if (!['image/jpeg', 'image/png', 'image/webp'].includes(shotUse.type)) ne.shot = 'Use JPG, PNG or WebP'; else if (shotUse.size > MAX) ne.shot = 'Maximum size is 10 MB';
    const pn = String(f.get('payout_name') ?? '').trim(); const pa = String(f.get('payout_number') ?? '').trim();
    if (pn.length < 3) ne.payout_name = 'Enter the account holder name'; if (!pa) ne.payout_number = method === 'bank' ? 'Enter your IBAN or account number' : 'Enter your mobile account number'; if (method === 'bank' && !String(f.get('payout_bank') ?? '').trim()) ne.payout_bank = 'Enter your bank name';
    if (f.get('confirmed') !== 'on') ne.confirmed = 'Please confirm the declaration';
    setErrs(ne); if (Object.keys(ne).length) return;
    const fd = new FormData(); fd.append('invoice', inv!); fd.append('screenshot', shotUse!); fd.append('note', String(f.get('note') ?? '')); fd.append('payout_method', method); fd.append('payout_name', pn); fd.append('payout_number', pa); fd.append('payout_bank', String(f.get('payout_bank') ?? '')); fd.append('confirmed', 'true');
    setStep('Uploading…'); setPct(1);
    // XHR (not fetch) so we get REAL upload progress.
    await new Promise<void>((resolve) => {
      const x = new XMLHttpRequest(); x.open('POST', '/api/portal/submit');
      x.upload.onprogress = (ev) => { if (ev.lengthComputable) { setPct(Math.min(95, Math.round((ev.loaded / ev.total) * 95))); setStep(ev.loaded >= ev.total ? 'Verifying files and saving…' : 'Uploading…'); } };
      x.onload = () => { let j: any = {}; try { j = JSON.parse(x.responseText); } catch {} if (x.status >= 200 && x.status < 300) { setPct(100); setDone(j.submissionCode); } else setErrs({ form: j.error ?? failText(x.status) }); resolve(); };
      x.onerror = () => { setErrs({ form: 'Connection problem — your upload did not reach the server. Check your internet and try again.' }); resolve(); };
      x.ontimeout = () => { setErrs({ form: 'The upload took too long. Check your internet connection and try again (a smaller screenshot helps).' }); resolve(); };
      x.timeout = 180000;
      x.send(fd);
    });
    setStep(''); setPct(0);
  }
  if (done) return (<div className="card text-center" role="status"><div className="text-5xl">✅</div><p className="mt-3 text-lg font-semibold">Your purchase documents have been submitted successfully. Your submission is now under review.</p><p className="mt-2">Submission ID: <span className="font-mono font-bold">{done}</span></p><div className="mt-6 flex flex-wrap justify-center gap-3"><button type="button" className="btn-primary" onClick={() => router.push('/dashboard/submissions')}>View my submissions</button><button type="button" className="btn-ghost" onClick={() => router.push('/dashboard')}>Back to dashboard</button></div></div>);
  return (<form onSubmit={submit} className="space-y-6" noValidate>
    <section className="card"><h2 className="mb-4 font-semibold">Student information <span className="text-xs font-normal text-white/50">(from your account)</span></h2>
      <dl className="grid gap-4 sm:grid-cols-2">{[['Full name', student.name], ['Account email', student.email], ['Hosting purchase email', student.hostingEmail], ['WhatsApp', student.whatsapp], ['Institute', student.institute], ['Student ID', student.code]].map(([k, v]) => <div key={k}><dt className="text-xs uppercase text-white/50">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></section>
    <section className="card space-y-5"><h2 className="font-semibold">Attachments</h2>
      <FilePick id="inv" label="Upload Hosting.com Purchase Invoice (PDF, max 10 MB)" accept="application/pdf" kind="pdf" file={inv} setFile={setInv} err={errs.inv} />
      <FilePick id="shot" label="Upload Order Completion Screenshot (JPG, PNG or WebP, max 10 MB)" accept="image/jpeg,image/png,image/webp" kind="image" file={shot} setFile={setShot} err={errs.shot} />
      <div><label className="label" htmlFor="note">Additional Message (Optional)</label><textarea id="note" name="note" rows={3} maxLength={1000} className="input" /></div></section>
    <section className="card space-y-5"><div><h2 className="font-semibold">Refund payment details</h2><p className="mt-1 text-sm text-white/60">Where should we send your refund? Double-check the details — the refund can only be sent to the account you enter here.</p></div>
      <div role="radiogroup" aria-label="Refund method" className="grid gap-3 sm:grid-cols-3">{([['easypaisa', 'Easypaisa', '📱'], ['jazzcash', 'JazzCash', '📲'], ['bank', 'Bank Account', '🏦']] as const).map(([v, l, i]) => (
        <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-semibold transition ${method === v ? 'border-brand-hiso bg-brand-hiso/15' : 'border-white/10 bg-white/[0.03] hover:bg-white/5'}`}>
          <input type="radio" name="payout_method_ui" value={v} checked={method === v} onChange={() => setMethod(v)} className="sr-only" /><span className="text-2xl" aria-hidden>{i}</span>{l}</label>))}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="payout_name">Account Holder Name</label><input id="payout_name" name="payout_name" autoComplete="off" maxLength={80} className="input" placeholder="Name as on the account" />{errs.payout_name && <p className="err">{errs.payout_name}</p>}</div>
        <div><label className="label" htmlFor="payout_number">{method === 'bank' ? 'IBAN / Account Number' : `${method === 'easypaisa' ? 'Easypaisa' : 'JazzCash'} Account Number`}</label><input id="payout_number" name="payout_number" autoComplete="off" inputMode={method === 'bank' ? 'text' : 'tel'} maxLength={34} className="input" placeholder={method === 'bank' ? 'PK36SCBL0000001123456702' : '03001234567'} />{errs.payout_number && <p className="err">{errs.payout_number}</p>}</div>
        {method === 'bank' && <div className="sm:col-span-2"><label className="label" htmlFor="payout_bank">Bank Name</label><input id="payout_bank" name="payout_bank" autoComplete="off" maxLength={80} className="input" placeholder="e.g. HBL, Meezan Bank, UBL" />{errs.payout_bank && <p className="err">{errs.payout_bank}</p>}</div>}</div></section>
    <label className="card flex items-start gap-3 text-sm"><input type="checkbox" name="confirmed" className="mt-1" /><span>I confirm that I purchased the Hosting.com Starter Plan using my registered email address and the provided referral link and coupon code.{errs.confirmed && <span className="err block">{errs.confirmed}</span>}</span></label>
    {busy && <div role="status"><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="grad-bg h-full transition-all" style={{ width: `${pct}%` }} /></div><p className="mt-2 text-sm text-white/70">{step}</p></div>}
    {errs.form && <p className="err" role="alert">{errs.form}</p>}
    <button className="btn-primary w-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit Purchase for Verification'}</button></form>);
}

'use client';
import { useState } from 'react';

/** Shows a value (selectable) and copies it; records the copy/open event server-side. */
export default function CopyCard({ title, value, kind, buttonLabel, openUrl }: { title: string; value: string; kind: 'referral' | 'coupon'; buttonLabel: string; openUrl?: boolean }) {
  const [toast, setToast] = useState('');
  const record = (type: string) => fetch('/api/portal/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type }) }).catch(() => {});
  async function copy() {
    try { await navigator.clipboard.writeText(value); } catch { const t = document.createElement('textarea'); t.value = value; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    setToast(`${kind === 'referral' ? 'Referral link' : 'Coupon code'} copied to clipboard ✓`); setTimeout(() => setToast(''), 2500);
    record(kind === 'referral' ? 'referral_copy' : 'coupon_copy');
  }
  return (<div className="card flex flex-col"><h3 className="text-sm font-semibold uppercase tracking-wider text-white/60">{title}</h3>
    <div className={`mt-3 select-all break-all rounded-xl border border-dashed border-brand-hiso/60 bg-brand-hiso/10 px-4 py-3 ${kind === 'coupon' ? 'text-2xl font-bold tracking-widest' : 'text-sm'}`} data-testid={kind}>{value}</div>
    <div className="mt-4 flex flex-wrap gap-3"><button onClick={copy} className="btn-primary !py-2">{buttonLabel}</button>
      {openUrl && <a href={value} target="_blank" rel="noopener noreferrer" onClick={() => record('referral_open')} className="btn-ghost !py-2">Open Hosting.com ↗</a>}</div>
    <p className="mt-3 h-5 text-sm text-emerald-300" role="status" aria-live="polite">{toast}</p></div>);
}

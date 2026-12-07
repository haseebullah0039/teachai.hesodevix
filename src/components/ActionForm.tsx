'use client';
import { startTransition, useActionState, useRef } from 'react';
import type { Result } from '@/app/admin/portal-actions';

/** Wraps a server action: shows success/error inline and (optionally) a confirmation modal before destructive actions. */
export default function ActionForm({ action, children, confirm, submitLabel, danger, className }: {
  action: (prev: Result | null, f: FormData) => Promise<Result>; children?: React.ReactNode; confirm?: string; submitLabel: string; danger?: boolean; className?: string }) {
  const [res, act, pending] = useActionState(action, null);
  const dlg = useRef<HTMLDialogElement>(null); const form = useRef<HTMLFormElement>(null);
  const btn = danger ? 'btn-ghost !py-2 text-red-300 border-red-400/40' : 'btn-primary !py-2';
  return (<form ref={form} onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => act(fd)); }} className={className ?? 'space-y-3'}>{children}
    <div className="flex flex-wrap items-center gap-3">
      {confirm ? <button type="button" className={btn} disabled={pending} onClick={() => dlg.current?.showModal()}>{submitLabel}</button> : <button className={btn} disabled={pending}>{pending ? 'Working…' : submitLabel}</button>}
      {res && <span role="status" className={`text-sm ${res.ok ? 'text-emerald-300' : 'text-red-400'}`}>{res.ok ? res.message : res.error}</span>}</div>
    {confirm && <dialog ref={dlg} className="rounded-2xl border border-white/15 bg-brand-panel p-6 text-white backdrop:bg-black/70"><p className="max-w-sm font-medium">{confirm}</p>
      <div className="mt-5 flex justify-end gap-3"><button type="button" className="btn-ghost !py-2" onClick={() => dlg.current?.close()}>Cancel</button>
        <button type="button" className="btn-primary !py-2" onClick={() => { dlg.current?.close(); form.current?.requestSubmit(); }}>Confirm</button></div></dialog>}</form>);
}

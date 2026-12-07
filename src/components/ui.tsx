const TONES: Record<string, string> = {
  pending: 'bg-amber-400/15 text-amber-300', submitted: 'bg-sky-400/15 text-sky-300', under_review: 'bg-sky-400/15 text-sky-300', verified: 'bg-emerald-400/15 text-emerald-300',
  approved: 'bg-emerald-400/15 text-emerald-300', processing: 'bg-violet-400/15 text-violet-300', refunded: 'bg-emerald-400/20 text-emerald-200', rejected: 'bg-red-400/15 text-red-300',
  additional_info_required: 'bg-orange-400/15 text-orange-300', active: 'bg-emerald-400/15 text-emerald-300', inactive: 'bg-white/10 text-white/60', disabled: 'bg-red-400/15 text-red-300',
  expired: 'bg-red-400/15 text-red-300', suspended: 'bg-red-400/15 text-red-300', deactivated: 'bg-white/10 text-white/60', open: 'bg-emerald-400/15 text-emerald-300', closed: 'bg-white/10 text-white/60', resolved: 'bg-sky-400/15 text-sky-300',
};
export const label = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
export function Badge({ s }: { s: string }) { return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${TONES[s] ?? 'bg-white/10'}`}>{label(s)}</span>; }
export function Field({ k, v }: { k: string; v: React.ReactNode }) { return <div><dt className="text-xs uppercase tracking-wider text-white/50">{k}</dt><dd className="mt-0.5 break-words font-medium">{v || '—'}</dd></div>; }
export const dt = (d: string | null | undefined) => d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

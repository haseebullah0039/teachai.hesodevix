'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export type Tab = { href: string; label: string; icon: keyof typeof ICONS };
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const ICONS = {
  home: <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h5v-6h4v6h5V10" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  ticket: <><path d="M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 1 0-6V6H3z" /><path d="M13 6v12" strokeDasharray="2 2.5" /></>,
  upload: <><path d="M12 16V4" /><path d="M7 9l5-5 5 5" /><path d="M4 16v4h16v-4" /></>,
  chat: <><path d="M4 5h16v11H9l-5 4z" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
  more: <><circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" /></>,
  book: <><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h11" /></>,
  list: <><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  logout: <><path d="M10 4H5v16h5" /><path d="M15 8l4 4-4 4M19 12H9" /></>,
  server: <><rect x="3" y="4" width="18" height="6" rx="1.5" /><rect x="3" y="14" width="18" height="6" rx="1.5" /><path d="M7 7h.01M7 17h.01" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
} as const;
export const Icon = ({ name, className = 'h-6 w-6' }: { name: keyof typeof ICONS; className?: string }) => <svg viewBox="0 0 24 24" className={className} aria-hidden {...P}>{ICONS[name]}</svg>;

/** Native-app style bottom navigation, shown on phones/tablets only (hidden ≥ lg). `more` items open a bottom sheet. */
export default function MobileTabBar({ tabs, more = [], logout, label }: { tabs: Tab[]; more?: Tab[]; logout?: () => void | Promise<void>; label: string }) {
  const path = usePathname(); const [sheet, setSheet] = useState(false); const [hash, setHash] = useState('');
  useEffect(() => { setSheet(false); }, [path]);
  useEffect(() => { const h = () => setHash(location.hash); h(); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  const active = (href: string) => href.includes('#') ? (path === href.split('#')[0] || href.startsWith('#')) && hash === '#' + href.split('#')[1] : href === '/dashboard' || href === '/' ? path === href && !hash : path.startsWith(href);
  const moreActive = more.some((m) => active(m.href));
  const cls = (on: boolean) => `flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition active:scale-90 ${on ? 'text-white' : 'text-white/50'}`;
  return (<>
    {sheet && <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="More">
      <button className="absolute inset-0 bg-black/60" aria-label="Close menu" onClick={() => setSheet(false)} />
      <div className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-white/15 bg-brand-panel p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/20" />
        <div className="grid grid-cols-3 gap-3">
          {more.map((m) => <Link key={m.href} href={m.href} onClick={() => setSheet(false)} className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold active:scale-95"><Icon name={m.icon} className="h-7 w-7 text-brand-hiso" />{m.label}</Link>)}
          {logout && <form action={logout} className="contents"><button className="flex flex-col items-center gap-2 rounded-2xl border border-red-400/30 bg-red-400/10 px-2 py-4 text-xs font-semibold text-red-300 active:scale-95"><Icon name="logout" className="h-7 w-7" />Logout</button></form>}
        </div></div></div>}
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-brand-ink/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-xl items-stretch px-2 pt-1.5">
        {tabs.map((t) => { const on = active(t.href); return (<Link key={t.href} href={t.href} aria-current={on ? 'page' : undefined} className={cls(on)}>
          <span className={`flex h-8 w-14 items-center justify-center rounded-full transition ${on ? 'grad-bg shadow-lg shadow-brand-teach/30' : ''}`}><Icon name={t.icon} className="h-[22px] w-[22px]" /></span>{t.label}</Link>); })}
        {more.length > 0 && <button type="button" onClick={() => setSheet(true)} aria-expanded={sheet} className={cls(moreActive || sheet)}>
          <span className={`flex h-8 w-14 items-center justify-center rounded-full transition ${moreActive || sheet ? 'grad-bg shadow-lg shadow-brand-teach/30' : ''}`}><Icon name="more" className="h-[22px] w-[22px]" /></span>More</button>}
      </div></nav></>);
}

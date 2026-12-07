'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/** Counts down to expiresAt using SERVER time (serverNow) so a wrong device clock cannot change the window. */
export default function WindowTimer({ expiresAt, serverNow }: { expiresAt: string; serverNow: number }) {
  const router = useRouter();
  const [offset] = useState(() => serverNow - Date.now());
  const [left, setLeft] = useState(() => new Date(expiresAt).getTime() - serverNow);
  useEffect(() => { const t = setInterval(() => setLeft(new Date(expiresAt).getTime() - (Date.now() + offset)), 1000); return () => clearInterval(t); }, [expiresAt, offset]);
  useEffect(() => { if (left <= 0) router.refresh(); }, [left <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  if (left <= 0) return <p className="font-bold text-red-300">Expired</p>;
  const s = Math.floor(left / 1000); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s % 60;
  return (<div role="timer" aria-live="off"><div className="text-3xl font-extrabold tabular-nums md:text-4xl">{h} <span className="text-base font-semibold text-white/60">Hours</span> : {String(m).padStart(2, '0')} <span className="text-base font-semibold text-white/60">Minutes</span> : {String(sec).padStart(2, '0')} <span className="text-base font-semibold text-white/60">s</span></div>
    <p className="mt-1 text-sm text-white/60">Remaining · expires {new Date(expiresAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p></div>);
}

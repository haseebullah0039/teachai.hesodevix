'use client';
import { useEffect, useState } from 'react';

/** Renders only while the configured date is in the future. Never shows an expired or fake countdown. */
export default function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now === null) return <div className="h-20" aria-hidden />;
  const diff = new Date(target).getTime() - now;
  if (diff <= 0) return null;
  const s = Math.floor(diff / 1000);
  const parts = [['Days', Math.floor(s / 86400)], ['Hours', Math.floor(s / 3600) % 24], ['Minutes', Math.floor(s / 60) % 60], ['Seconds', s % 60]] as const;
  return (
    <div className="flex gap-3" role="timer" aria-label="Time until seminar starts">
      {parts.map(([l, v]) => (
        <div key={l} className="w-20 rounded-xl border border-white/15 bg-white/5 py-3 text-center">
          <div className="text-3xl font-extrabold tabular-nums">{String(v).padStart(2, '0')}</div>
          <div className="text-xs uppercase tracking-wider text-white/60">{l}</div>
        </div>))}
    </div>);
}

/** Logo or wordmark. Uses the admin-uploaded logo when present; otherwise a text wordmark (no invented logos). */
export function Logo({ name, url, className = 'h-9' }: { name: 'TeachAI' | 'HesoDevixStudio'; url?: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt={`${name} logo`} className={`${className} w-auto object-contain`} />;
  return <span className={`text-xl font-extrabold tracking-tight ${name === 'TeachAI' ? 'text-brand-teach' : 'text-brand-hiso'}`}>{name}</span>;
}
export function Collab({ teach, hiso }: { teach?: string; hiso?: string }) {
  return (<span className="flex items-center gap-3"><Logo name="TeachAI" url={teach} /><span className="text-white/50">×</span><Logo name="HesoDevixStudio" url={hiso} /></span>);
}

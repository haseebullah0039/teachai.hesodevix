import Link from 'next/link';
import { Collab } from './Brand';
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (<main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10">
    <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-teach/25 blur-3xl" /><div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-brand-hiso/20 blur-3xl" />
    <div className="relative w-full max-w-md"><Link href="/" className="mb-6 flex justify-center"><Collab /></Link>
      <div className="card !p-8"><h1 className="text-2xl font-extrabold">{title}</h1>{subtitle && <p className="mt-1 text-sm text-white/60">{subtitle}</p>}<div className="mt-6">{children}</div></div>
      <p className="mt-6 text-center text-xs text-white/40"><Link href="/" className="underline">← Back to website</Link></p></div></main>);
}

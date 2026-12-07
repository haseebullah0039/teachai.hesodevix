import Link from 'next/link';
import { Collab } from '@/components/Brand';
export const metadata = { title: 'Email verification' };
export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const ok = (await searchParams).status === 'ok';
  return (<main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10">
    <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-teach/25 blur-3xl" /><div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-brand-hiso/20 blur-3xl" />
    <div className="relative w-full max-w-lg"><Link href="/" className="mb-6 flex justify-center"><Collab /></Link>
      <div className="card !p-10 text-center" role="status">
        <div className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full text-5xl ${ok ? 'bg-emerald-400/15 text-emerald-300 ring-4 ring-emerald-400/20' : 'bg-red-400/15 text-red-300 ring-4 ring-red-400/20'}`}>{ok ? '✓' : '!'}</div>
        <h1 className="mt-6 text-3xl font-extrabold">{ok ? 'Verification Completed 🎉' : 'Link invalid or expired'}</h1>
        <p className="mx-auto mt-3 max-w-sm text-white/70">{ok
          ? 'Your email address has been verified successfully. Your TeachAI × HesoDevixStudio student account is now active. Welcome aboard!'
          : 'This verification link is invalid, already used, or has expired. Sign in to request a new verification email.'}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><Link href="/auth/login" className="btn-primary">{ok ? 'Sign In to Your Account' : 'Go to Sign In'}</Link><Link href="/" className="btn-ghost">Go to Home Page</Link></div>
        <p className="mt-6 text-xs text-white/40">Need help? contact@hesodevixstudio.com</p></div></div></main>);
}

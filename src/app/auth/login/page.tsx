import AuthShell from '@/components/AuthShell';
import LoginForm from '@/components/LoginForm';
export const metadata = { title: 'Student Sign In' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; blocked?: string; verify_failed?: string; verified?: string; reset?: string }> }) {
  const sp = await searchParams;
  return (<AuthShell title="Student sign in" subtitle="Access your dashboard, hosting offer and support chat.">
    {sp.verified && <p className="mb-4 text-sm text-emerald-300" role="status">✓ Email verified. You can sign in now.</p>}
    {sp.reset && <p className="mb-4 text-sm text-emerald-300" role="status">✓ Password updated. Sign in with your new password.</p>}
    {sp.blocked && <p className="err mb-4" role="alert">Sign-in is currently unavailable for this account. Please contact support.</p>}
    {sp.verify_failed && <p className="err mb-4" role="alert">That verification link is invalid or has expired. Sign in to request a new one.</p>}
    <LoginForm next={sp.next} /></AuthShell>);
}

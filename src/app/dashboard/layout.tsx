import Link from 'next/link';
import { requireStudent } from '@/lib/portal';
import { signOut } from '@/app/admin/actions';
import NotificationBell from '@/components/NotificationBell';
import { Collab } from '@/components/Brand';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Student Dashboard', robots: { index: false, follow: false } };
const NAV = [['/dashboard', 'Dashboard Overview', '📊'], ['/dashboard/offer', 'Hosting Referral & Coupon', '🎟️'], ['/dashboard/instructions', 'Purchase Instructions', '📋'], ['/dashboard/submit', 'Submit Purchase Details', '📤'], ['/dashboard/submissions', 'My Submissions', '🗂️'], ['/dashboard/chat', 'Live Chat', '💬'], ['/dashboard/profile', 'My Profile', '👤']];
export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireStudent();
  return (<div className="min-h-screen lg:flex">
    <aside className="border-b border-white/10 bg-brand-panel p-4 lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <Link href="/" className="mb-6 block px-2"><Collab /></Link>
      <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Student dashboard">{NAV.map(([h, l, i]) => <Link key={h} href={h} className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white"><span aria-hidden>{i}</span>{l}</Link>)}
        <form action={signOut} className="lg:mt-4"><button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-300 hover:bg-white/10"><span aria-hidden>🚪</span>Logout</button></form></nav></aside>
    <div className="min-w-0 flex-1"><header className="flex items-center justify-between border-b border-white/10 px-5 py-3 lg:px-8"><span className="text-sm text-white/60">{ctx.profile.full_name} · {ctx.studentCode}</span><NotificationBell audience="student" /></header>
      <div className="p-5 lg:p-8">{!ctx.verified && <div className="mb-6 rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 text-sm text-amber-200" role="alert">Please verify your email address ({ctx.profile.email}). Referral links, coupons and purchase submission stay locked until it is verified.</div>}{children}</div></div></div>);
}

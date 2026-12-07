import Link from 'next/link';
import { requireAdmin } from '@/lib/admin-auth';
import { adminSignOut as signOut } from '../actions';
import NotificationBell from '@/components/NotificationBell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin', robots: { index: false, follow: false } };
const NAV = [['/admin', 'Overview', '📊'], ['/admin/accounts', 'Student accounts', '🎓'], ['/admin/submissions', 'Purchase submissions', '✅'], ['/admin/chat', 'Live chat', '💬'], ['/admin/campaign', 'Referral & campaign', '🎟️'], ['/admin/institutes', 'Institutes', '🏫'], ['/admin/content', 'Website content', '✏️'], ['/admin/students', 'Seminar registrations', '📝'], ['/admin/logs', 'Activity log', '🧾']];
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (<div className="min-h-screen lg:flex">
    <aside className="border-b border-white/10 bg-brand-panel p-4 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <div className="mb-6 px-2"><div className="text-lg font-extrabold"><span className="text-brand-teach">TeachAI</span> × <span className="text-brand-hiso">HisoDevix</span></div><div className="text-xs text-white/50">Admin dashboard</div></div>
      <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">{NAV.map(([h, l, i]) => <Link key={h} href={h} className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white"><span aria-hidden>{i}</span>{l}</Link>)}
        <a href="/" target="_blank" className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10">↗ View website</a></nav>
      <form action={signOut} className="mt-6 hidden border-t border-white/10 pt-4 text-xs text-white/50 lg:block"><div className="mb-2 truncate">{user.email}</div><button className="btn-ghost !px-3 !py-1 w-full">Sign out</button></form></aside>
    <div className="min-w-0 flex-1"><header className="flex items-center justify-end gap-4 border-b border-white/10 px-5 py-3 lg:px-8"><span className="text-sm text-white/50">{user.email}</span><NotificationBell audience="admin" /></header>
      <div className="p-5 lg:p-8">{children}<form action={signOut} className="mt-10 lg:hidden"><button className="btn-ghost">Sign out</button></form></div></div></div>);
}

import { requireStudent } from '@/lib/portal';
import { one } from '@/lib/db';
import ProfileForm from '@/components/ProfileForm';
import { Badge, Field, dt } from '@/components/ui';
export default async function Profile() {
  const ctx = await requireStudent(); const p = ctx.profile; const sub = await one('SELECT id FROM purchase_submissions WHERE user_id = ? AND superseded = 0', [ctx.user.id]);
  return (<div className="max-w-3xl space-y-6"><h1 className="text-3xl font-extrabold">My Profile</h1>
    <section className="card"><dl className="grid gap-4 sm:grid-cols-2"><Field k="Email (cannot be changed)" v={p.email} /><Field k="Institute (set by admin)" v={p.institutes?.name} /><Field k="Student ID" v={<span className="font-mono">{ctx.studentCode}</span>} /><Field k="Account status" v={<Badge s={p.account_status} />} /><Field k="Account created" v={dt(p.created_at)} /><Field k="Email verified" v={ctx.verified ? 'Yes' : 'No'} /></dl></section>
    <section className="card"><h2 className="mb-4 font-semibold">Edit details</h2><ProfileForm name={p.full_name} whatsapp={p.whatsapp} hostingEmail={p.hosting_email || p.email} locked={!!sub} /></section>
    <p className="text-sm text-white/50">To change your email or institute, contact support via Live Chat.</p></div>);
}

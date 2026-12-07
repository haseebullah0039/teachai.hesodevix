import { rows } from '@/lib/db';
import { getCampaign } from '@/lib/portal';
import AuthShell from '@/components/AuthShell';
import SignupForm from '@/components/SignupForm';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Create Student Account' };
export default async function Page() {
  let institutes: { id: string; name: string }[] = []; let open = true;
  try { institutes = await rows('SELECT id, name FROM institutes WHERE is_active = 1 ORDER BY sort_order'); open = (await getCampaign()).registration_open; } catch {}
  return (<AuthShell title="Create your student account" subtitle="Verify your email to unlock the hosting offer."><SignupForm institutes={institutes} open={open} /></AuthShell>);
}

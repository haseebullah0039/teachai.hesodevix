import 'server-only';
import { redirect } from 'next/navigation';
import { getSessionUser } from './auth';
import { one } from './db';
import { notifyStudent } from './audit';

export type Campaign = {
  provider_name: string; plan_name: string; referral_url: string | null; coupon_code: string | null; refund_amount_pkr: number; refund_target_text: string;
  default_validity_hours: number; registration_open: boolean; login_enabled: boolean; referral_visible: boolean; coupon_visible: boolean;
  submissions_open: boolean; campaign_expires_at: string | null; guest_chat_enabled: boolean;
};
export type Offer = { id: string; status: 'inactive' | 'active' | 'disabled'; activated_at: string | null; expires_at: string | null; validity_hours: number | null };
export type Profile = { id: string; full_name: string; email: string; whatsapp: string; hosting_email: string | null; institute_id: string; account_status: 'active' | 'suspended' | 'deactivated'; created_at: string; institutes: { name: string } };

export async function getCampaign(): Promise<Campaign> {
  const r = await one<Campaign>('SELECT * FROM campaign_settings WHERE id = 1'); if (!r) throw new Error('campaign_settings row missing — import database/schema.sql'); return r;
}
export type OfferState = 'inactive' | 'active' | 'expired' | 'disabled';
/** Single source of truth for the submission window; always evaluated with SERVER time. */
export function offerState(o: Pick<Offer, 'status' | 'expires_at'> | null | undefined, c?: Pick<Campaign, 'campaign_expires_at'>, now = Date.now()): OfferState {
  if (!o || o.status === 'inactive') return 'inactive';
  if (o.status === 'disabled') return 'disabled';
  if (!o.expires_at || new Date(o.expires_at).getTime() <= now) return 'expired';
  if (c?.campaign_expires_at && new Date(c.campaign_expires_at).getTime() <= now) return 'expired';
  return 'active';
}
export async function getStudentContext() {
  const user = await getSessionUser(); if (!user) return null;
  const p = await one<any>('SELECT p.*, i.name AS institute_name, sa.student_code FROM profiles p JOIN institutes i ON i.id = p.institute_id LEFT JOIN student_accounts sa ON sa.user_id = p.id WHERE p.id = ?', [user.id]);
  if (!p) return null;
  const offer = (await one<Offer>('SELECT * FROM hosting_offers WHERE user_id = ?', [user.id])) ?? null;
  const { institute_name, student_code, ...rest } = p;
  return { user, profile: { ...rest, institutes: { name: institute_name } } as Profile, studentCode: (student_code ?? '') as string, offer, campaign: await getCampaign(), verified: user.emailVerified };
}
export type StudentCtx = NonNullable<Awaited<ReturnType<typeof getStudentContext>>>;

/** Page guard. Redirects unauthenticated users; suspended/deactivated accounts and disabled logins are blocked. */
export async function requireStudent(): Promise<StudentCtx> {
  const ctx = await getStudentContext();
  if (!ctx) redirect('/auth/login');
  if (!ctx.campaign.login_enabled || ctx.profile.account_status !== 'active') redirect('/auth/login?blocked=1');
  if (ctx.offer && offerState(ctx.offer, ctx.campaign) === 'active' && new Date(ctx.offer.expires_at!).getTime() - Date.now() < 6 * 3600e3)
    await notifyStudent(ctx.user.id, 'Submission window closing soon', 'Less than 6 hours left to submit your purchase documents.', '/dashboard/submit', `expiry-soon:${ctx.offer.id}:${ctx.offer.expires_at}`);
  return ctx;
}
export async function studentForApi(): Promise<{ ctx: StudentCtx } | { error: string; status: number }> {
  const ctx = await getStudentContext();
  if (!ctx) return { error: 'Please sign in.', status: 401 };
  if (!ctx.campaign.login_enabled) return { error: 'Student login is currently disabled.', status: 403 };
  if (ctx.profile.account_status !== 'active') return { error: 'Your account is not active. Contact support.', status: 403 };
  return { ctx };
}
/** Why a student may not submit right now (null = may submit). */
export function submissionBlock(ctx: StudentCtx): string | null {
  if (!ctx.verified) return 'Verify your email address first.';
  if (!ctx.campaign.submissions_open) return 'Submissions are currently closed.';
  const st = offerState(ctx.offer, ctx.campaign);
  if (st === 'inactive') return 'Your hosting offer has not been activated yet. Please wait for an administrator to activate it.';
  if (st === 'disabled') return 'Your hosting offer is disabled. Please contact support.';
  if (st === 'expired') return 'Your submission window has expired. Contact support if you need an extension.';
  return null;
}

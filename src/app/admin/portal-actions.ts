'use server';
import { revalidatePath } from 'next/cache';
import { one, rows, exec, tx, uuid, isDup } from '@/lib/db';
import { assertAdmin } from '@/lib/admin-auth';
import { audit, notifyStudent } from '@/lib/audit';
import { getCampaign } from '@/lib/portal';
import { getSettings } from '@/lib/settings';
import { zonedToUtc } from '@/lib/tz';
import { nameField, phoneField } from '@/lib/validation';
import { destroyUserSessions } from '@/lib/auth';
import { removeTree } from '@/lib/storage';

export type Result = { ok: boolean; error?: string; message?: string };
const str = (f: FormData, k: string) => { const v = String(f.get(k) ?? '').trim(); return v === '' ? null : v; };
const num = (f: FormData, k: string) => { const v = str(f, k); return v === null ? null : Number(v); };
async function run(fn: () => Promise<string | void>): Promise<Result> {
  try { return { ok: true, message: (await fn()) || 'Saved ✓' }; } catch (e: any) { return { ok: false, error: e?.issues?.[0]?.message ?? e?.message ?? 'Failed' }; }
}
const refresh = () => ['/admin', '/admin/accounts', '/admin/submissions', '/admin/campaign', '/admin/institutes', '/admin/chat', '/'].forEach((p) => revalidatePath(p));
const httpUrl = (v: string | null) => { if (!v) return null; const u = new URL(v); if (!/^https?:$/.test(u.protocol)) throw new Error('URL must be http(s)'); void u; return v.trim(); };
const uuidOk = (s: string) => /^[0-9a-f-]{36}$/.test(s);

// ---------- campaign ----------
export async function saveCampaign(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const tz = (await getSettings()).seminar_timezone; const exp = str(f, 'campaign_expires_local');
    const b = (k: string) => (f.get(k) === 'on' ? 1 : 0);
    const row = { provider_name: str(f, 'provider_name') ?? 'Hosting.com', plan_name: str(f, 'plan_name') ?? 'Starter Plan', referral_url: httpUrl(str(f, 'referral_url')),
      coupon_code: String(f.get('coupon_code') ?? '').trim() || null,          // exact spelling/spacing kept (only outer whitespace trimmed)
      refund_amount_pkr: Math.max(0, Math.round(num(f, 'refund_amount_pkr') ?? 0)), refund_target_text: str(f, 'refund_target_text') ?? '', default_validity_hours: Math.max(1, Math.round(num(f, 'default_validity_hours') ?? 48)) };
    await exec(`UPDATE campaign_settings SET provider_name=?, plan_name=?, referral_url=?, coupon_code=?, refund_amount_pkr=?, refund_target_text=?, default_validity_hours=?, registration_open=?, login_enabled=?, referral_visible=?, coupon_visible=?, submissions_open=?, guest_chat_enabled=?, campaign_expires_at=?, updated_at=? WHERE id=1`,
      [row.provider_name, row.plan_name, row.referral_url, row.coupon_code, row.refund_amount_pkr, row.refund_target_text, row.default_validity_hours, b('registration_open'), b('login_enabled'), b('referral_visible'), b('coupon_visible'), b('submissions_open'), b('guest_chat_enabled'), exp ? new Date(zonedToUtc(exp, tz)) : null, new Date()]);
    await audit(a, 'campaign.update', 'campaign', '1', row); refresh();
  });
}
// ---------- institutes ----------
export async function saveInstitute(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const id = str(f, 'id'); const name = str(f, 'name'); if (!name) throw new Error('Name is required');
    const active = f.get('is_active') === 'on' ? 1 : 0; const order = num(f, 'sort_order') ?? 0;
    try { if (id) await exec('UPDATE institutes SET name=?, is_active=?, sort_order=? WHERE id=?', [name, active, order, id]); else await exec('INSERT INTO institutes (id, name, is_active, sort_order) VALUES (?,?,?,?)', [uuid(), name, active, order]); }
    catch (e) { if (isDup(e)) throw new Error('An institute with this name already exists'); throw e; }
    await audit(a, id ? 'institute.update' : 'institute.create', 'institute', id ?? name, { name, active }); refresh();
  });
}
// ---------- student accounts ----------
export async function updateStudent(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const id = String(f.get('id')); if (!uuidOk(id)) throw new Error('Bad id');
    const name = nameField.parse(f.get('fullName')); const wa = phoneField.parse(f.get('whatsapp')); const inst = String(f.get('instituteId'));
    if (!(await one('SELECT id FROM institutes WHERE id=?', [inst]))) throw new Error('Unknown institute');
    await exec('UPDATE profiles SET full_name=?, whatsapp=?, institute_id=?, updated_at=? WHERE id=?', [name, wa, inst, new Date(), id]);
    await audit(a, 'student.update', 'student', id); refresh();
  });
}
/** Lets an admin confirm a student's email by hand (e.g. while SMTP is not configured or a verification email never arrived). */
export async function verifyEmailManually(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const id = String(f.get('id')); if (!uuidOk(id)) throw new Error('Bad request');
    const r = await exec('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?', [new Date(), id]);
    if (!r.affectedRows) throw new Error('Account not found');
    await notifyStudent(id, 'Email verified', 'Your email has been confirmed by an administrator. You can now use your dashboard.', '/dashboard');
    await audit(a, 'student.verify_email', 'student', id); refresh();
  });
}
export async function setAccountStatus(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const id = String(f.get('id')); const status = String(f.get('status'));
    if (!uuidOk(id) || !['active', 'suspended', 'deactivated'].includes(status)) throw new Error('Bad request');
    await exec('UPDATE profiles SET account_status=?, updated_at=? WHERE id=?', [status, new Date(), id]);
    await exec('UPDATE users SET is_blocked=? WHERE id=?', [status === 'active' ? 0 : 1, id]);        // blocks sign-in
    if (status !== 'active') await destroyUserSessions(id);                                          // signs the student out immediately
    await notifyStudent(id, `Account ${status}`, status === 'active' ? 'Your account has been re-activated.' : 'Please contact support.', '/dashboard');
    await audit(a, `student.${status}`, 'student', id); refresh();
  });
}
/** Hard delete. Removes: user, profile, offers, submissions, refunds, chat, events, notifications (FK cascade) and ALL stored documents.
 *  Retained: only the audit-log line (student ID + action, no name/email/phone). */
export async function deleteAccount(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const id = String(f.get('id')); if (!uuidOk(id)) throw new Error('Bad id');
    if (await one('SELECT 1 FROM admin_users WHERE user_id=?', [id])) throw new Error('Administrator accounts cannot be deleted here.');
    const acct = await one<{ student_code: string }>('SELECT student_code FROM student_accounts WHERE user_id=?', [id]);
    await removeTree(id); await exec('DELETE FROM users WHERE id=?', [id]);
    await audit(a, 'student.delete', 'student', acct?.student_code ?? id, { retention: 'all personal data and documents removed' }); refresh();
    return 'Account and all associated data deleted';
  });
}
// ---------- offer window ----------
const setOffer = (id: string, patch: Record<string, unknown>) => { const keys = Object.keys(patch); return exec(`UPDATE hosting_offers SET ${keys.map((k) => `${k}=?`).join(', ')}, updated_at=? WHERE user_id=?`, [...keys.map((k) => patch[k]), new Date(), id]); };
export async function offerAction(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const id = String(f.get('id')); const op = String(f.get('op')); if (!uuidOk(id)) throw new Error('Bad id');
    const o = await one<any>('SELECT * FROM hosting_offers WHERE user_id=?', [id]); if (!o) throw new Error('Offer not found'); const c = await getCampaign(); const now = Date.now();
    const hours = num(f, 'hours'); const validity = o.validity_hours ?? c.default_validity_hours;
    if (op === 'activate') { const h = hours ?? validity; if (!(h > 0)) throw new Error('Hours must be positive'); await setOffer(id, { status: 'active', activated_at: new Date(now), expires_at: new Date(now + h * 3600e3), validity_hours: hours ?? o.validity_hours });
      await notifyStudent(id, 'Hosting offer activated', `You have ${h} hours to submit your purchase documents.`, '/dashboard/offer'); }
    else if (op === 'extend') { if (!hours || hours <= 0) throw new Error('Enter hours to extend'); const base = Math.max(o.expires_at ? new Date(o.expires_at).getTime() : 0, now); await setOffer(id, { status: 'active', expires_at: new Date(base + hours * 3600e3), activated_at: o.activated_at ? new Date(o.activated_at) : new Date(now) });
      await notifyStudent(id, 'Submission window extended', `Extended by ${hours} hours.`, '/dashboard/submit'); }
    else if (op === 'set_expiry') { const local = str(f, 'expires_local'); if (!local) throw new Error('Choose a date and time'); const tz = (await getSettings()).seminar_timezone; await setOffer(id, { status: 'active', expires_at: new Date(zonedToUtc(local, tz)), activated_at: o.activated_at ? new Date(o.activated_at) : new Date(now) }); await notifyStudent(id, 'Submission deadline updated', undefined, '/dashboard/submit'); }
    else if (op === 'set_validity') { await setOffer(id, { validity_hours: hours && hours > 0 ? Math.round(hours) : null }); }
    else if (op === 'disable') { await setOffer(id, { status: 'disabled' }); await notifyStudent(id, 'Hosting offer disabled', 'Please contact support.', '/dashboard/chat'); }
    else if (op === 'reenable') { await setOffer(id, { status: 'active' }); await notifyStudent(id, 'Hosting offer re-enabled', undefined, '/dashboard/offer'); }
    else throw new Error('Unknown action');
    await audit(a, `offer.${op}`, 'student', id, { hours }); refresh();
  });
}
export async function bulkActivate(_: Result | null, __: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const c = await getCampaign(); const now = Date.now();
    const offers = await rows<any>("SELECT o.user_id, o.validity_hours FROM hosting_offers o JOIN profiles p ON p.id=o.user_id WHERE o.status='inactive' AND p.account_status='active'");
    for (const o of offers) { const h = o.validity_hours ?? c.default_validity_hours; await setOffer(o.user_id, { status: 'active', activated_at: new Date(now), expires_at: new Date(now + h * 3600e3) }); await notifyStudent(o.user_id, 'Hosting offer activated', `You have ${h} hours to submit your purchase documents.`, '/dashboard/offer'); }
    await audit(a, 'offer.bulk_activate', 'campaign', '1', { count: offers.length }); refresh(); return `Activated ${offers.length} offers`;
  });
}
// ---------- submissions & refunds ----------
export async function reviewSubmission(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const id = String(f.get('id')); if (!uuidOk(id)) throw new Error('Bad id');
    const vs = String(f.get('verification_status')); const rs = String(f.get('refund_status'));
    if (!['pending', 'under_review', 'verified', 'rejected', 'additional_info_required'].includes(vs)) throw new Error('Bad verification status');
    if (!['submitted', 'under_review', 'approved', 'processing', 'refunded', 'rejected', 'additional_info_required'].includes(rs)) throw new Error('Bad refund status');
    const via = str(f, 'verified_via'); const feedback = str(f, 'student_feedback'); const notes = str(f, 'admin_notes'); const txn = str(f, 'transaction_ref');
    const sub = await one<{ user_id: string; submission_code: string }>('SELECT user_id, submission_code FROM purchase_submissions WHERE id=?', [id]);
    const refund = await one<{ status: string; completed_at: string | null }>('SELECT status, completed_at FROM refund_requests WHERE submission_id=?', [id]);
    if (!sub || !refund) throw new Error('Not found');
    if (vs === 'verified' && !via) throw new Error('Select the official source used to confirm this purchase (affiliate dashboard / provider API). A screenshot alone is not proof.');
    if (['approved', 'processing', 'refunded'].includes(rs) && vs !== 'verified') throw new Error('A refund can only be approved after the purchase is Verified.');
    if (rs === 'refunded' && !txn) throw new Error('Enter the transaction reference to mark the refund as completed.');
    if (refund.status === 'refunded' && rs !== 'refunded') throw new Error('A completed refund cannot be reverted.');
    if ((vs === 'rejected' || rs === 'rejected') && !feedback) throw new Error('Provide a reason for the student.');
    if ((vs === 'additional_info_required' || rs === 'additional_info_required') && !feedback) throw new Error('Tell the student what is needed.');
    const now = new Date();
    await tx(async (q) => {
      await q.exec('UPDATE purchase_submissions SET verification_status=?, verified_via=?, student_feedback=?, admin_notes=?, reviewed_by=?, reviewed_at=? WHERE id=?', [vs, vs === 'verified' ? via : null, feedback, notes, a.id, now, id]);
      await q.exec('UPDATE refund_requests SET status=?, student_feedback=?, admin_notes=?, transaction_ref=?, completed_at=?, updated_at=? WHERE submission_id=?', [rs, feedback, notes, txn, rs === 'refunded' ? new Date(refund.completed_at ?? now) : null, now, id]);
    });
    const msg: Record<string, string> = { verified: 'Your purchase has been verified.', rejected: 'Your submission was rejected.', additional_info_required: 'Additional information is required.' };
    if (msg[vs]) await notifyStudent(sub.user_id, `Submission ${sub.submission_code}: ${vs.replace(/_/g, ' ')}`, msg[vs], '/dashboard/submissions', `ver:${id}:${vs}`);
    if (['approved', 'processing', 'refunded', 'rejected'].includes(rs)) await notifyStudent(sub.user_id, `Refund ${rs}`, rs === 'refunded' ? `Refund completed. Reference: ${txn}` : undefined, '/dashboard/submissions', `ref:${id}:${rs}`);
    await audit(a, 'submission.review', 'submission', sub.submission_code, { verification: vs, refund: rs, via }); refresh();
  });
}
// ---------- chat ----------
export async function setChatStatus(_: Result | null, f: FormData): Promise<Result> {
  return run(async () => {
    const a = await assertAdmin(); const id = String(f.get('id')); const status = String(f.get('status')); if (!uuidOk(id) || !['open', 'closed', 'resolved'].includes(status)) throw new Error('Bad request');
    await exec('UPDATE live_chat_conversations SET status=?, assigned_to=IF(?=1, ?, assigned_to) WHERE id=?', [status, f.get('assign') === 'me' ? 1 : 0, a.id, id]); await audit(a, `chat.${status}`, 'chat', id); refresh();
  });
}

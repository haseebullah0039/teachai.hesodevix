import 'server-only';
import { exec, uuid } from './db';

export async function audit(admin: { id: string; email?: string | null }, action: string, targetType?: string, targetId?: string, details: Record<string, unknown> = {}) {
  await exec('INSERT INTO admin_activity_logs (admin_id, admin_email, action, target_type, target_id, details) VALUES (?,?,?,?,?,?)', [admin.id, admin.email ?? null, action, targetType ?? null, targetId ?? null, JSON.stringify(details)]);
}
/** In-app notifications. dedupeKey makes repeated calls idempotent (INSERT IGNORE on the unique key). */
export async function notifyStudent(userId: string, title: string, body?: string, link?: string, dedupeKey?: string) {
  await exec('INSERT IGNORE INTO notifications (id, audience, user_id, title, body, link, dedupe_key) VALUES (?,?,?,?,?,?,?)', [uuid(), 'student', userId, title, body ?? null, link ?? null, dedupeKey ?? null]);
}
export async function notifyAdmins(title: string, body?: string, link?: string, dedupeKey?: string) {
  await exec('INSERT IGNORE INTO notifications (id, audience, user_id, title, body, link, dedupe_key) VALUES (?,?,NULL,?,?,?,?)', [uuid(), 'admin', title, body ?? null, link ?? null, dedupeKey ?? null]);
}

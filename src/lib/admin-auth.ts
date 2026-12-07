import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getSessionUser } from './auth';
import { one } from './db';

/** Admin = valid session AND a row in admin_users. Checked on every page, action and API route. */
export const getAdmin = cache(async () => {
  const u = await getSessionUser(); if (!u) return null;
  const row = await one('SELECT user_id FROM admin_users WHERE user_id = ?', [u.id]);
  return row ? { id: u.id, email: u.email } : null;
});
export async function requireAdmin() { const u = await getAdmin(); if (!u) redirect('/admin/login'); return u; }
export async function assertAdmin() { const u = await getAdmin(); if (!u) throw new Error('Unauthorized'); return u; }

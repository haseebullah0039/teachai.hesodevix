import { NextResponse } from 'next/server';
import { consumeAuthToken } from '@/lib/auth';
import { exec } from '@/lib/db';

/** Email-verification link target. Token is single-use and expires after 24 hours. */
export async function GET(req: Request) {
  const url = new URL(req.url); const uid = await consumeAuthToken(url.searchParams.get('token') ?? '', 'verify');
  if (!uid) return NextResponse.redirect(new URL('/auth/verified?status=failed', url.origin));
  await exec('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?', [new Date(), uid]);
  return NextResponse.redirect(new URL('/auth/verified?status=ok', url.origin));
}

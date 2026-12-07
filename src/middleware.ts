import { NextResponse, type NextRequest } from 'next/server';

/** Edge middleware can't query MySQL, so it only does a cheap "has a session cookie?" redirect.
 *  The REAL checks (valid session, admin_users membership, account status, email verification) run server-side on every page and API route. */
export function middleware(req: NextRequest) {
  const has = !!req.cookies.get('tai_session')?.value; const { pathname } = req.nextUrl;
  if (!has && pathname.startsWith('/admin') && pathname !== '/admin/login') return NextResponse.redirect(new URL('/admin/login', req.url));
  if (!has && pathname.startsWith('/dashboard')) { const u = new URL('/auth/login', req.url); u.searchParams.set('next', pathname); return NextResponse.redirect(u); }
  return NextResponse.next();
}
export const config = { matcher: ['/admin/:path*', '/dashboard/:path*'] };

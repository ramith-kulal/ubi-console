/**
 * middleware.js — gate every route and API path except the login pair.
 *
 * This runs in the Edge runtime, so it uses jose to actually verify the JWT
 * signature. A middleware that only checks "is a cookie present" is trivially
 * bypassed by setting any cookie value.
 *
 * WHAT THIS CHECKS, AND WHAT IT DOES NOT
 *
 * Signature, issuer, audience, expiry, and that the token is an *access* token
 * rather than the longer-lived refresh one. It does NOT consult the revocation
 * list: that lives on disk and the Edge runtime has no filesystem.
 *
 * So this is a gate, not the last word. Every API route reaches the database
 * through requireSession() and the root layout renders through getSession(),
 * both in lib/session-server.js and both Node — and both check revocation. A
 * revoked token can therefore still get a routing decision out of this file,
 * and still cannot read a row or render the shell.
 */

import { NextResponse } from 'next/server';
import { ACCESS_COOKIE, verifySessionToken } from './lib/auth.js';

/**
 * /api/auth/refresh is public because it is by definition reached when the
 * access token is no longer good. It is not unauthenticated — it demands a
 * valid, unrevoked, httpOnly refresh cookie.
 */
const PUBLIC_PATHS = new Set(['/login', '/api/login', '/api/auth/refresh']);

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  const session = await verifySessionToken(token);

  if (session) {
    return NextResponse.next();
  }

  // APIs get a clean 401 — a 307 to an HTML login page would make fetch()
  // callers parse markup and report a nonsense error.
  if (pathname.startsWith('/api/')) {
    return new NextResponse(
      JSON.stringify({ error: 'Not authenticated', code: 'ACCESS_EXPIRED' }),
      { status: 401, headers: { 'content-type': 'application/json' } }
    );
  }

  const loginUrl = new URL('/login', request.url);
  if (pathname !== '/') loginUrl.searchParams.set('next', pathname);
  const redirect = NextResponse.redirect(loginUrl);

  // Clear the stale access cookie so the browser stops resending it. The
  // REFRESH cookie is deliberately left alone: it is very likely still valid,
  // and the login page can trade it for a new pair rather than making someone
  // retype a password because their laptop slept.
  if (token) redirect.cookies.delete(ACCESS_COOKIE);
  return redirect;
}

export const config = {
  // Everything except Next's own static output and the favicon.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

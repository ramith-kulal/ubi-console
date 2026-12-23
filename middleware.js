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
/**
 * /api/auth/refresh is public because it is by definition reached when the
 * access token is no longer good.
 *
 * /api/logout is public for the same reason, and leaving it out was a real
 * bug: once the 2h access token lapsed, the Edge gate answered 401 and the
 * logout handler never ran — so nothing was revoked, neither cookie was
 * cleared, and the still-valid refresh cookie let the login page sign the user
 * straight back in. Neither route is unauthenticated: both derive everything
 * from verified cookie tokens and do nothing when none verifies.
 */
const PUBLIC_PATHS = new Set(['/login', '/api/login', '/api/auth/refresh', '/api/logout']);

/* ------------------------------------------------------------- host gate */

/**
 * The names this console will answer to.
 *
 * WHY THIS EXISTS
 *
 * Binding 127.0.0.1 is the real control, and a reverse proxy in front is the
 * real front door. Neither helps if the process is ever started on 0.0.0.0 by
 * hand — which has happened — because then http://<public-ip>:4300/ reaches
 * Next directly and never passes through Apache at all. No amount of vhost
 * configuration can refuse a request that never arrives at the vhost.
 *
 * This is the backstop that lives with the app, so it travels with it: a
 * request whose Host is not a name we expect is refused here, whatever the
 * process happened to bind to.
 *
 * DEFAULT-DENY, AND WHAT THAT COSTS YOU
 *
 * The default allowlist is loopback only, because that is the documented way
 * in (`ssh -L 4300:localhost:4300`, then http://localhost:4300). The moment
 * this app is served under a real name, that name MUST be added:
 *
 *   OPS_ALLOWED_HOSTS=mockops.whatsloan.com
 *
 * Without it the proxied site answers 404 for everything, because
 * `ProxyPreserveHost On` forwards the browser's Host and the browser's Host is
 * the domain. Comma-separated for more than one.
 *
 * The port is stripped before comparing: :4300 through a tunnel and :443
 * through a proxy are the same name, and making someone configure both is a
 * way to be locked out at 2am for no benefit.
 */
function allowedHosts() {
  const configured = (process.env.OPS_ALLOWED_HOSTS || '')
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);

  return new Set(['localhost', '127.0.0.1', '[::1]', ...configured]);
}

/**
 * The host the BROWSER used, as opposed to the one this process is bound to.
 *
 * `X-Forwarded-Host` is preferred because Apache sets it with
 * `RequestHeader set`, which overwrites whatever the client sent. On a direct
 * hit there is no proxy and no such header, so the Host header is used.
 *
 * A forged `X-Forwarded-Host` cannot turn this into an open redirect: this is
 * the same value the allowlist below is checked against, so anything not on
 * the list is a 404 long before it can reach the Location header. That
 * coupling is the point — split the two and the gate guards one host while
 * the redirect trusts another.
 *
 * A comma-separated value means it passed through more than one proxy; the
 * first entry is the original client's.
 */
function effectiveHost(request) {
  const header =
    request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  return header.split(',')[0].trim().toLowerCase();
}

/**
 * The scheme the BROWSER used. Apache terminates TLS and forwards over plain
 * HTTP to the loopback port, so without this every redirect would downgrade a
 * user from https to http.
 */
function effectiveProto(request) {
  const forwarded = (request.headers.get('x-forwarded-proto') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (forwarded === 'https' || forwarded === 'http') return forwarded;
  return request.nextUrl.protocol.replace(':', '') || 'http';
}

function hostAllowed(host) {
  // No Host at all is HTTP/1.0 or a bare socket probe. Neither is a browser.
  if (!host) return false;
  return allowedHosts().has(host.replace(/:\d+$/, ''));
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const host = effectiveHost(request);

  if (!hostAllowed(host)) {
    return new NextResponse('Not found', {
      status: 404,
      headers: { 'content-type': 'text/plain' },
    });
  }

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

  /*
   * Built against the origin the BROWSER used, not the one this process is
   * bound to.
   *
   * `new URL('/login', request.url)` was the bug behind the proxy. Apache
   * terminates TLS and forwards over plain HTTP to the loopback port, so
   * `request.url` here is http://localhost:4300/... and every unauthenticated
   * hit on https://mockops.whatsloan.com/ answered
   * `Location: http://localhost:4300/login` — a host that exists only on the
   * server. /login itself was fine, because it is public and never reaches
   * this line, which is why only the bare domain appeared broken.
   *
   * A relative Location would be the tidy fix and Next rejects it: middleware
   * responses are re-parsed with `new URL(location)` internally, so anything
   * but an absolute url is a 500.
   *
   * `host` has already passed the allowlist above, so this origin can only
   * ever be a name we configured — there is no open redirect in here.
   */
  const loginUrl = new URL(`${effectiveProto(request)}://${host}`);
  loginUrl.pathname = '/login';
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

/**
 * auth.js — session issuing/verification for UBI Ops.
 *
 * Deliberately NOT ubi-backend's CLOGIN / banker-role system: "which developer
 * may run raw queries and deploy builds" is a different question from bank-staff
 * privileges, and conflating them would grant ops powers along bank hierarchy.
 *
 * jose (not jsonwebtoken) so middleware.js can genuinely *verify* the signature
 * in the Edge runtime instead of merely observing that a cookie exists.
 *
 * ── Why there are two tokens ────────────────────────────────────────────────
 *
 * A single 12-hour token meant a copied cookie was good for the rest of the day
 * and logout did nothing about it — clearing a cookie in one browser does not
 * un-issue the token someone already has. The pair splits that:
 *
 *   access  (2h)  sent on every request, verified by the Edge middleware.
 *   refresh (12h) sent only to /api/auth/refresh, which mints a new pair.
 *
 * Both carry the same `sid` (session id). Logout revokes the `sid`, which kills
 * the access token, the refresh token, and every token later minted from it —
 * see lib/token-revocation.js. The access token's short life is what bounds the
 * damage: a stolen access token dies on its own within two hours even if the
 * revocation list is never consulted.
 *
 * ── What this file may NOT do ──────────────────────────────────────────────
 *
 * middleware.js imports it and runs in the Edge runtime, so nothing here may
 * touch `fs`, `node:crypto` or anything else Node-only. Revocation therefore
 * lives in a separate Node-only module and is enforced in lib/session-server.js,
 * which every API route and the root layout already go through. The middleware
 * is a signature-and-expiry gate, not the last word.
 */

import { SignJWT, jwtVerify } from 'jose';

/** The access-token cookie. Name unchanged, so existing sessions still parse. */
export const ACCESS_COOKIE = 'ubi_ops_session';
export const REFRESH_COOKIE = 'ubi_ops_refresh';

/** Back-compat alias — middleware.js and older call sites use this name. */
export const COOKIE_NAME = ACCESS_COOKIE;

/**
 * Two hours, not fifteen minutes.
 *
 * This console is used in long sittings over an SSH tunnel, and the refresh is
 * driven by a timer in the browser. Too short an access life means a laptop
 * that slept through lunch lands on the login page even though its refresh
 * token is still perfectly valid, because the Edge middleware redirects before
 * any client code gets to refresh. Two hours covers a nap; twelve would be the
 * old problem back again.
 */
export const ACCESS_TTL_SECONDS = 2 * 60 * 60;
export const REFRESH_TTL_SECONDS = 12 * 60 * 60; // one working day

/**
 * The hard ceiling on a login, however often it is refreshed.
 *
 * Rotation alone has no end: each refresh mints another 12-hour token, so a
 * token stolen once could be rolled forward forever and an operator removed
 * from users.json would keep working until they chose to stop. `ath` (auth
 * time) is stamped at login and carried through every rotation unchanged, and
 * the refresh route refuses to rotate past it. Re-entering a password is the
 * only way to start the clock again.
 */
export const MAX_SESSION_SECONDS = 24 * 60 * 60;

/** Back-compat: some callers imported this to size the cookie. */
export const SESSION_TTL_SECONDS = ACCESS_TTL_SECONDS;

const ISSUER = 'ubi-ops';
const AUDIENCE = 'ubi-ops-console';

export const TOKEN_TYPE_ACCESS = 'access';
export const TOKEN_TYPE_REFRESH = 'refresh';

let cachedSecret = null;

/** Encoded JWT_SECRET. Throws loudly rather than falling back to a default. */
export function getSecret() {
  if (cachedSecret) return cachedSecret;
  const raw = process.env.JWT_SECRET;
  if (!raw || raw.length < 32) {
    throw new Error('JWT_SECRET missing or shorter than 32 chars — set it in .env.local');
  }
  cachedSecret = new TextEncoder().encode(raw);
  return cachedSecret;
}

/**
 * A random id, from Web Crypto so it works in both runtimes.
 *
 * `Math.random()` would be a real bug here and not a style point: jti and sid
 * are what revocation keys on, and predictable ids would let someone revoke
 * another person's session, or guess one.
 */
function randomId() {
  return globalThis.crypto.randomUUID();
}

/** A fresh session id, shared by one login's access and refresh tokens. */
export function newSessionId() {
  return randomId();
}

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

async function sign(payload, ttlSeconds) {
  const now = nowSeconds();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + ttlSeconds)
    .setJti(randomId())
    .sign(getSecret());
}

export async function createAccessToken(username, sid, ath) {
  return sign({ sub: username, sid, ath, typ: TOKEN_TYPE_ACCESS }, ACCESS_TTL_SECONDS);
}

export async function createRefreshToken(username, sid, ath) {
  // Never past the absolute ceiling: a token that outlives the session it
  // belongs to would make the ceiling advisory.
  const remaining = ath + MAX_SESSION_SECONDS - nowSeconds();
  const ttl = Math.min(REFRESH_TTL_SECONDS, Math.max(remaining, 0));
  return sign({ sub: username, sid, ath, typ: TOKEN_TYPE_REFRESH }, ttl);
}

/**
 * Both tokens for one login (or one rotation), sharing a session id.
 *
 * `ath` is the moment the password was actually entered. On a rotation the
 * caller passes the ORIGINAL value through, which is what makes
 * MAX_SESSION_SECONDS a ceiling on the login rather than on each token.
 */
export async function createTokenPair(username, sid = newSessionId(), ath = nowSeconds()) {
  const [accessToken, refreshToken] = await Promise.all([
    createAccessToken(username, sid, ath),
    createRefreshToken(username, sid, ath),
  ]);
  return { sid, ath, accessToken, refreshToken };
}

/** True once a login has run past its absolute ceiling, whatever its tokens say. */
export function sessionAgedOut(ath) {
  if (!ath) return false; // tokens minted before `ath` existed
  return nowSeconds() - ath > MAX_SESSION_SECONDS;
}

/**
 * Verify a token and confirm it is the kind the caller expects.
 *
 * The `typ` check is the point. Without it a refresh token — which lives six
 * times longer — would be accepted anywhere an access token is, and the short
 * access life that bounds a theft would be worth nothing.
 *
 * Returns { username, sid, jti, exp, typ } or null. Never throws on a bad token.
 */
export async function verifyToken(token, expectedType) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['HS256'],
    });

    if (!payload.sub) return null;
    if (expectedType && payload.typ !== expectedType) return null;

    return {
      username: payload.sub,
      sid: payload.sid || null,
      jti: payload.jti || null,
      exp: payload.exp || 0,
      ath: payload.ath || null,
      typ: payload.typ || null,
    };
  } catch {
    return null;
  }
}

/**
 * Verify an access token.
 *
 * Signature and expiry only — this is what the Edge middleware can do. It does
 * NOT consult the revocation list, because that needs the filesystem. Node-side
 * callers must use lib/session-server.js `getSession()`, which layers the
 * revocation check on top of this.
 */
export async function verifySessionToken(token) {
  const claims = await verifyToken(token, TOKEN_TYPE_ACCESS);
  if (!claims) return null;
  if (sessionAgedOut(claims.ath)) return null;
  return {
    username: claims.username,
    sid: claims.sid,
    jti: claims.jti,
    exp: claims.exp,
    ath: claims.ath,
  };
}

/* -------------------------------------------------------------- cookies */

/**
 * Whether the session cookies are marked `Secure`.
 *
 * The default is OFF, and that default is load-bearing rather than lazy: the
 * app binds 127.0.0.1 and is reached over an SSH tunnel, i.e. plain HTTP. A
 * Secure cookie is never sent over plain HTTP at all, so turning this on for a
 * tunnelled instance does not harden anything — it locks every operator out,
 * and the symptom (login appears to succeed, next request is anonymous) points
 * nowhere near the cause.
 *
 * This is now DERIVED from the request rather than configured, because a flag
 * nobody sets is a flag that does not protect anybody. The route passes what
 * the browser actually used -- `requestIsHttps(headers)` below -- and the
 * cookie gets Secure exactly when that is true. Behind the TLS-terminating
 * proxy the session cookies are Secure automatically; through the plain-HTTP
 * loopback tunnel they are not, and login keeps working. No deploy step to
 * forget, and no window where cookies are issued unprotected on a public
 * domain because an env var was missed.
 *
 * `OPS_SECURE_COOKIES` remains as a manual override for a proxy that forwards
 * no scheme header at all: `1` forces Secure on, `0` forces it off.
 *
 * Read per call rather than captured at module load, so the value can be set
 * in the environment of an already-built bundle.
 */
function secureCookies(detected) {
  const flag = process.env.OPS_SECURE_COOKIES;
  if (flag === '1' || flag === 'true') return true;
  if (flag === '0' || flag === 'false') return false;
  return Boolean(detected);
}

/**
 * Did the BROWSER reach us over HTTPS?
 *
 * Apache terminates TLS and forwards to the loopback port in the clear, so the
 * scheme this process sees is always http and is never the answer. The proxy
 * sets X-Forwarded-Proto with `RequestHeader set`, which overwrites whatever a
 * client sent, so on the deployment that matters this header is trustworthy.
 *
 * Forging it can only ADD the Secure flag to your own cookies, which costs the
 * forger their own session and gains them nothing -- so there is no need to
 * treat it as hostile. Takes a Headers object rather than importing
 * next/headers, because this module is also loaded by Edge middleware where
 * that import does not exist.
 */
export function requestIsHttps(headers) {
  if (!headers || typeof headers.get !== 'function') return false;
  const proto = (headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  if (proto) return proto === 'https';
  // No proxy in front: fall back to how the connection reached this process.
  return (headers.get('x-forwarded-ssl') || '').toLowerCase() === 'on';
}

/**
 * SameSite strict plus httpOnly is what carries the weight regardless of the
 * flag above: no cross-site request sends these at all, and no script can read
 * them.
 */
function baseCookie(maxAge, secure) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: secureCookies(secure),
    path: '/',
    maxAge,
  };
}

export function accessCookieOptions(secure) {
  return { name: ACCESS_COOKIE, ...baseCookie(ACCESS_TTL_SECONDS, secure) };
}

export function refreshCookieOptions(secure) {
  return { name: REFRESH_COOKIE, ...baseCookie(REFRESH_TTL_SECONDS, secure) };
}

/** Back-compat for callers that only knew about the one cookie. */
export function sessionCookieOptions() {
  return accessCookieOptions();
}

/**
 * The shape that expires a cookie.
 *
 * An explicit empty value with maxAge 0 rather than a bare delete, because the
 * cookie has to be overwritten on exactly the same path it was set on or the
 * browser keeps the old one and the user stays "logged in".
 */
export function expiredCookie(name, secure) {
  return {
    name,
    value: '',
    httpOnly: true,
    sameSite: 'strict',
    secure: secureCookies(secure),
    path: '/',
    maxAge: 0,
  };
}

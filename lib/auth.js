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

async function sign(payload, ttlSeconds) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + ttlSeconds)
    .setJti(randomId())
    .sign(getSecret());
}

export async function createAccessToken(username, sid) {
  return sign({ sub: username, sid, typ: TOKEN_TYPE_ACCESS }, ACCESS_TTL_SECONDS);
}

export async function createRefreshToken(username, sid) {
  return sign({ sub: username, sid, typ: TOKEN_TYPE_REFRESH }, REFRESH_TTL_SECONDS);
}

/** Both tokens for one login (or one rotation), sharing a session id. */
export async function createTokenPair(username, sid = newSessionId()) {
  const [accessToken, refreshToken] = await Promise.all([
    createAccessToken(username, sid),
    createRefreshToken(username, sid),
  ]);
  return { sid, accessToken, refreshToken };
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
  return { username: claims.username, sid: claims.sid, jti: claims.jti, exp: claims.exp };
}

/* -------------------------------------------------------------- cookies */

/**
 * `secure` is false throughout on purpose: the app is reached over an SSH
 * tunnel to 127.0.0.1, i.e. plain HTTP, and a Secure cookie would simply never
 * be sent — locking everyone out rather than protecting anything. SameSite
 * strict plus httpOnly is what is actually carrying the weight here.
 */
function baseCookie(maxAge) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: false,
    path: '/',
    maxAge,
  };
}

export function accessCookieOptions() {
  return { name: ACCESS_COOKIE, ...baseCookie(ACCESS_TTL_SECONDS) };
}

export function refreshCookieOptions() {
  return { name: REFRESH_COOKIE, ...baseCookie(REFRESH_TTL_SECONDS) };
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
export function expiredCookie(name) {
  return { name, value: '', httpOnly: true, sameSite: 'strict', secure: false, path: '/', maxAge: 0 };
}

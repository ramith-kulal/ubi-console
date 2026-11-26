import { cookies } from 'next/headers';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  TOKEN_TYPE_REFRESH,
  expiredCookie,
  verifySessionToken,
  verifyToken,
} from '@/lib/auth';
import { revokeSession } from '@/lib/token-revocation';
import { dropSessionsFor } from '@/lib/ecdh-store';

export const runtime = 'nodejs';

/**
 * Log out — and mean it.
 *
 * Clearing the cookies only logs out the browser doing the asking. The session
 * id is revoked as well, so a copy of either token taken from somewhere else
 * stops verifying too. That is the whole difference between "this browser has
 * forgotten its token" and "that token no longer works".
 *
 * Both tokens are read because either one alone identifies the session, and the
 * access token may well have expired by the time someone gets round to clicking
 * logout — in which case the refresh token, which lives six times longer, is the
 * one that still needs killing.
 */
export async function POST() {
  const jar = cookies();

  const accessClaims = await verifySessionToken(jar.get(ACCESS_COOKIE)?.value);
  const refreshClaims = await verifyToken(jar.get(REFRESH_COOKIE)?.value, TOKEN_TYPE_REFRESH);

  const sid = accessClaims?.sid || refreshClaims?.sid || null;
  if (sid) {
    // Hold the entry until the longest-lived token on this session would have
    // expired anyway; past that it is protecting nothing.
    const until = Math.max(accessClaims?.exp || 0, refreshClaims?.exp || 0);
    revokeSession(sid, until);
    // The derived AES keys belong to this login and are useless after it. Drop
    // them rather than leave them sitting in memory for their full hour.
    dropSessionsFor(sid);
    console.log(`[auth] logout user=${accessClaims?.username || refreshClaims?.username} sid=${sid}`);
  }

  // Cleared unconditionally. A token we could not verify is still a cookie the
  // browser will keep resending, and the operator asked to be logged out.
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    const cleared = expiredCookie(name);
    jar.set(cleared.name, cleared.value, cleared);
  }

  return Response.json({ ok: true });
}

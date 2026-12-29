import { cookies, headers } from 'next/headers';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REFRESH_TTL_SECONDS,
  TOKEN_TYPE_REFRESH,
  expiredCookie,
  requestIsHttps,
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
    /*
     * Bounded by the longest life ANY token on this sid could have, not by the
     * exp of the ones in this browser's jar.
     *
     * Using the presented exp was a real bug: if someone else had already
     * rotated this session they hold a newer token with a later exp, and the
     * denylist entry would lapse while their token was still signature-valid —
     * quietly un-revoking the session some hours after the logout that was
     * supposed to end it. No refresh token can be minted with more than
     * REFRESH_TTL_SECONDS left, so this is a safe upper bound, and
     * revokeSession never shortens an existing entry.
     */
    const until = Math.floor(Date.now() / 1000) + REFRESH_TTL_SECONDS;
    revokeSession(sid, until);
    // The derived AES keys belong to this login and are useless after it. Drop
    // them rather than leave them sitting in memory for their full hour.
    dropSessionsFor(sid);
    console.log(`[auth] logout user=${accessClaims?.username || refreshClaims?.username} sid=${sid}`);
  }

  // Cleared unconditionally. A token we could not verify is still a cookie the
  // browser will keep resending, and the operator asked to be logged out.
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    const cleared = expiredCookie(name, requestIsHttps(headers()));
    jar.set(cleared.name, cleared.value, cleared);
  }

  return Response.json({ ok: true });
}

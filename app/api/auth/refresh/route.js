import { cookies, headers } from 'next/headers';
import {
  REFRESH_COOKIE,
  REFRESH_TTL_SECONDS,
  TOKEN_TYPE_REFRESH,
  accessCookieOptions,
  requestIsHttps,
  createTokenPair,
  expiredCookie,
  refreshCookieOptions,
  sessionAgedOut,
  verifyToken,
} from '@/lib/auth';
import { userExists } from '@/lib/session-server';
import {
  isRevoked,
  revokeJti,
  revokeSession,
  wasSpentRecently,
} from '@/lib/token-revocation';

export const runtime = 'nodejs';

/**
 * Exchange a refresh token for a new pair.
 *
 * This route is in the middleware's public list, because by definition it is
 * reached when the access token is no longer good. It is not unauthenticated:
 * it requires a valid, unrevoked refresh cookie, which is httpOnly and
 * SameSite=strict.
 *
 * ── Rotation, and why the old token is burned ──────────────────────────────
 *
 * Every refresh mints a new refresh token and revokes the one just spent. That
 * turns a stolen refresh token from a 12-hour skeleton key into something with
 * a race attached: whoever uses it second finds it already revoked.
 *
 * ── Reuse detection ────────────────────────────────────────────────────────
 *
 * Presenting an already-spent refresh token is not a normal event. Either the
 * token leaked and a second party is replaying it, or a copy outlived its
 * rotation. Both mean the session is no longer exclusively the operator's, so
 * the whole `sid` is revoked rather than just that token. That does lock the
 * legitimate user out and force a fresh login — which is the point. The
 * alternative is letting a session that is demonstrably shared keep running.
 */
export async function POST() {
  const jar = cookies();
  const presented = jar.get(REFRESH_COOKIE)?.value;

  const claims = await verifyToken(presented, TOKEN_TYPE_REFRESH);
  if (!claims) {
    return Response.json(
      { error: 'No valid refresh token', code: 'REFRESH_INVALID' },
      { status: 401 }
    );
  }

  /*
   * The absolute ceiling. Rotation on its own never ends: each refresh mints
   * another 12-hour token, so without this a token stolen once could be rolled
   * forward indefinitely. Past the ceiling the only way on is a password.
   */
  if (sessionAgedOut(claims.ath)) {
    revokeSession(claims.sid, fullWindow());
    clear(jar);
    return Response.json(
      { error: 'Session has reached its maximum age — sign in again', code: 'SESSION_AGED_OUT' },
      { status: 401 }
    );
  }

  /*
   * The account must still exist. Removing someone from users.json otherwise
   * does nothing to the session they are already holding.
   */
  if (!userExists(claims.username)) {
    console.error(`[auth] refresh for an account that no longer exists: ${claims.username}`);
    revokeSession(claims.sid, fullWindow());
    clear(jar);
    return Response.json(
      { error: 'Account no longer exists', code: 'ACCOUNT_GONE' },
      { status: 401 }
    );
  }

  // The session was ended deliberately — logout, or an earlier reuse.
  if (isRevoked({ sid: claims.sid })) {
    clear(jar);
    return Response.json(
      { error: 'Session has been ended', code: 'SESSION_REVOKED' },
      { status: 401 }
    );
  }

  // This exact token was already spent.
  if (isRevoked({ jti: claims.jti })) {
    /*
     * ...but seconds ago? Then this is two tabs sharing one cookie jar, both
     * refreshing on mount, and the loser arrived with a token the winner had
     * already spent. Killing the session for that would log someone out for
     * opening a second tab.
     *
     * 200 is the honest answer: the browser's jar already holds the new pair
     * the winning tab was handed, so the session really is fine — this request
     * simply did not have to do anything. No tokens are issued here, so a
     * genuine attacker replaying inside the window gains nothing either; what
     * the window costs is detection of a theft replayed within 30 seconds.
     */
    if (wasSpentRecently(claims.jti)) {
      console.log(`[auth] refresh race for user=${claims.username} sid=${claims.sid} — ignored`);
      return Response.json({ ok: true, raced: true, username: claims.username });
    }

    // Spent long ago and presented again: the legitimate client was handed a
    // newer token and has no reason to still be using this one.
    console.error(
      `[auth] refresh token REUSE detected user=${claims.username} sid=${claims.sid} ` +
        '— revoking the whole session'
    );
    // The full window, NOT this token's exp: whoever rotated before us holds a
    // newer token with a later expiry, and bounding the entry by the older
    // one would let the "killed" session come back to life when it lapsed.
    revokeSession(claims.sid, fullWindow());
    clear(jar);
    return Response.json(
      { error: 'Session has been ended', code: 'REFRESH_REUSED' },
      { status: 401 }
    );
  }

  // Burn the one being spent BEFORE issuing its replacement, so a crash between
  // the two leaves the old token dead rather than alive alongside a new one.
  revokeJti(claims.jti, claims.exp);

  // claims.ath is carried through unchanged — see MAX_SESSION_SECONDS.
  const { accessToken, refreshToken } = await createTokenPair(
    claims.username,
    claims.sid,
    claims.ath || undefined
  );

  const https = requestIsHttps(headers());
  const access = accessCookieOptions(https);
  const refresh = refreshCookieOptions(https);
  jar.set(access.name, accessToken, access);
  jar.set(refresh.name, refreshToken, refresh);

  return Response.json({ ok: true, username: claims.username });
}

/**
 * The longest life any token on a session could still have.
 *
 * Revocation entries are bounded by this rather than by the exp of whatever
 * token happened to be presented, because a party that already rotated holds
 * something newer.
 */
function fullWindow() {
  return Math.floor(Date.now() / 1000) + REFRESH_TTL_SECONDS;
}

function clear(jar) {
  const cleared = expiredCookie(REFRESH_COOKIE, requestIsHttps(headers()));
  jar.set(cleared.name, cleared.value, cleared);
}

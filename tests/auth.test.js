/**
 * auth.test.js — the token pair, and what logout is supposed to mean.
 *
 * The properties worth holding onto:
 *   - a refresh token must never be accepted where an access token is expected,
 *     or its six-times-longer life silently becomes the session length;
 *   - revoking a session must kill tokens that were already issued, because
 *     that is the entire difference between "logged out" and "cookie cleared".
 */

process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-jwt-secret-value-at-least-32-chars-long!!';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REVOCATION_PATH = path.join(
  fs.mkdtempSync(path.join(os.tmpdir(), 'ubi-ops-revocation-')),
  'revoked-tokens.json'
);
process.env.OPS_REVOCATION_PATH = REVOCATION_PATH;

import { describe, it, expect } from './harness.js';
import {
  ACCESS_TTL_SECONDS,
  REFRESH_TTL_SECONDS,
  TOKEN_TYPE_ACCESS,
  TOKEN_TYPE_REFRESH,
  MAX_SESSION_SECONDS,
  createTokenPair,
  createRefreshToken,
  newSessionId,
  sessionAgedOut,
  verifySessionToken,
  verifyToken,
  accessCookieOptions,
  refreshCookieOptions,
  expiredCookie,
} from '../lib/auth.js';
import {
  isRevoked,
  revokeJti,
  revokeSession,
  resetRevocationCache,
  wasSpentRecently,
  REFRESH_RACE_GRACE_SECONDS,
} from '../lib/token-revocation.js';

const nowish = () => Math.floor(Date.now() / 1000);

describe('auth: the token pair', () => {
  it('issues an access and a refresh token sharing one session id', async () => {
    const { sid, accessToken, refreshToken } = await createTokenPair('ramith');

    const access = await verifyToken(accessToken, TOKEN_TYPE_ACCESS);
    const refresh = await verifyToken(refreshToken, TOKEN_TYPE_REFRESH);

    expect(access.username).toBe('ramith');
    expect(refresh.username).toBe('ramith');
    expect(access.sid).toBe(sid);
    expect(refresh.sid).toBe(sid);
  });

  it('gives every token its own id, so one can be revoked without the other', async () => {
    const { accessToken, refreshToken } = await createTokenPair('ramith');
    const access = await verifyToken(accessToken, TOKEN_TYPE_ACCESS);
    const refresh = await verifyToken(refreshToken, TOKEN_TYPE_REFRESH);

    expect(Boolean(access.jti)).toBeTruthy();
    expect(Boolean(refresh.jti)).toBeTruthy();
    expect(access.jti === refresh.jti).toBeFalsy();
  });

  it('refuses a refresh token where an access token is expected', async () => {
    // Without the typ check this would pass, and the 2h access life would be
    // worth nothing: anyone holding the 12h token could use it everywhere.
    const { refreshToken } = await createTokenPair('ramith');
    expect(await verifySessionToken(refreshToken)).toBeNull();
    expect(await verifyToken(refreshToken, TOKEN_TYPE_ACCESS)).toBeNull();
  });

  it('refuses an access token where a refresh token is expected', async () => {
    const { accessToken } = await createTokenPair('ramith');
    expect(await verifyToken(accessToken, TOKEN_TYPE_REFRESH)).toBeNull();
  });

  it('gives the refresh token a longer life than the access token', async () => {
    const { accessToken, refreshToken } = await createTokenPair('ramith');
    const access = await verifyToken(accessToken, TOKEN_TYPE_ACCESS);
    const refresh = await verifyToken(refreshToken, TOKEN_TYPE_REFRESH);

    expect(refresh.exp > access.exp).toBeTruthy();
    expect(access.exp - nowish() <= ACCESS_TTL_SECONDS + 2).toBeTruthy();
    expect(refresh.exp - nowish() <= REFRESH_TTL_SECONDS + 2).toBeTruthy();
  });

  it('returns null for a tampered token rather than throwing', async () => {
    const { accessToken } = await createTokenPair('ramith');
    const tampered = `${accessToken.slice(0, -4)}AAAA`;
    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken('not-a-jwt')).toBeNull();
    expect(await verifySessionToken('')).toBeNull();
    expect(await verifySessionToken(undefined)).toBeNull();
  });

  it('issues unpredictable session ids', () => {
    const seen = new Set();
    for (let i = 0; i < 200; i += 1) seen.add(newSessionId());
    expect(seen.size).toBe(200);
  });
});

describe('auth: cookies', () => {
  it('keeps both cookies httpOnly and SameSite=strict', () => {
    for (const options of [accessCookieOptions(), refreshCookieOptions()]) {
      expect(options.httpOnly).toBeTruthy();
      expect(options.sameSite).toBe('strict');
      expect(options.path).toBe('/');
    }
  });

  it('expires a cookie on the same path it was set on', () => {
    // A different path leaves the original in place and the user stays logged in.
    const cleared = expiredCookie('ubi_ops_session');
    expect(cleared.path).toBe(accessCookieOptions().path);
    expect(cleared.maxAge).toBe(0);
    expect(cleared.value).toBe('');
  });
});

describe('auth: revocation is what makes logout real', () => {
  it('starts with nothing revoked', async () => {
    resetRevocationCache();
    const { sid, accessToken } = await createTokenPair('ramith');
    const claims = await verifyToken(accessToken, TOKEN_TYPE_ACCESS);
    expect(isRevoked({ sid, jti: claims.jti })).toBeFalsy();
  });

  it('revoking a session kills tokens that were already issued', async () => {
    const { sid, accessToken, refreshToken } = await createTokenPair('ramith');
    const access = await verifyToken(accessToken, TOKEN_TYPE_ACCESS);
    const refresh = await verifyToken(refreshToken, TOKEN_TYPE_REFRESH);

    revokeSession(sid, refresh.exp);

    // The signatures still verify — that is the nature of a bearer token — and
    // the revocation list is the only thing standing between a copied cookie
    // and a working session.
    expect(Boolean(await verifyToken(accessToken, TOKEN_TYPE_ACCESS))).toBeTruthy();
    expect(isRevoked({ sid, jti: access.jti })).toBeTruthy();
    expect(isRevoked({ sid, jti: refresh.jti })).toBeTruthy();
  });

  it('revoking one token does not touch the rest of the session', async () => {
    const { sid, refreshToken } = await createTokenPair('ramith');
    const refresh = await verifyToken(refreshToken, TOKEN_TYPE_REFRESH);

    revokeJti(refresh.jti, refresh.exp);

    expect(isRevoked({ jti: refresh.jti })).toBeTruthy();
    expect(isRevoked({ sid })).toBeFalsy();
  });

  it('does not revoke a session that merely looks similar', async () => {
    const a = await createTokenPair('ramith');
    const b = await createTokenPair('someone-else');
    revokeSession(a.sid, nowish() + 3600);

    expect(isRevoked({ sid: a.sid })).toBeTruthy();
    expect(isRevoked({ sid: b.sid })).toBeFalsy();
  });

  it('survives a restart — the list is on disk, not in memory', async () => {
    const { sid } = await createTokenPair('ramith');
    revokeSession(sid, nowish() + 3600);

    // What a process restart looks like from this module's point of view.
    resetRevocationCache();

    expect(isRevoked({ sid })).toBeTruthy();
    expect(fs.existsSync(REVOCATION_PATH)).toBeTruthy();
  });

  it('forgets entries once the token would have expired anyway', async () => {
    const { sid } = await createTokenPair('ramith');
    // An expiry already in the past: the entry protects nothing.
    revokeSession(sid, nowish() - 10);
    expect(isRevoked({ sid })).toBeFalsy();
  });

  it('never shortens an existing entry', async () => {
    const sid = newSessionId();
    revokeSession(sid, nowish() + 3600);
    revokeSession(sid, nowish() + 10); // a shorter-lived token on the same session
    resetRevocationCache();
    expect(isRevoked({ sid })).toBeTruthy();
  });

  it('ignores an empty id rather than revoking everything', () => {
    revokeSession(null, nowish() + 3600);
    revokeJti(undefined, nowish() + 3600);
    expect(isRevoked({})).toBeFalsy();
    expect(isRevoked({ sid: null, jti: null })).toBeFalsy();
  });
});

describe('auth: telling a second tab from a second party', () => {
  it('treats a replay moments after the token was spent as a race', async () => {
    // Two tabs opened together both refresh on mount and both present the same
    // cookie. Revoking the session for that would log someone out for opening
    // a second tab.
    const { refreshToken } = await createTokenPair('ramith');
    const refresh = await verifyToken(refreshToken, TOKEN_TYPE_REFRESH);

    revokeJti(refresh.jti, refresh.exp);

    expect(isRevoked({ jti: refresh.jti })).toBeTruthy();
    expect(wasSpentRecently(refresh.jti)).toBeTruthy();
  });

  it('treats a replay after the window as genuine reuse', async () => {
    const { refreshToken } = await createTokenPair('ramith');
    const refresh = await verifyToken(refreshToken, TOKEN_TYPE_REFRESH);

    revokeJti(refresh.jti, refresh.exp);

    // A zero-second grace is the same question asked later: still revoked, but
    // no longer excusable as a race.
    expect(isRevoked({ jti: refresh.jti })).toBeTruthy();
    expect(wasSpentRecently(refresh.jti, -1)).toBeFalsy();
  });

  it('has never heard of a token that was not spent', () => {
    expect(wasSpentRecently('a-token-nobody-spent')).toBeFalsy();
    expect(wasSpentRecently(null)).toBeFalsy();
  });

  it('keeps the grace window short enough to be a race and not a loophole', () => {
    // The window is the time a stolen-and-replayed token goes undetected, so
    // it has to stay in "two tabs started together" territory.
    expect(REFRESH_RACE_GRACE_SECONDS <= 60).toBeTruthy();
    expect(REFRESH_RACE_GRACE_SECONDS > 0).toBeTruthy();
  });
});

describe('auth: the absolute session ceiling', () => {
  it('lets a fresh login through', () => {
    expect(sessionAgedOut(nowish())).toBeFalsy();
    expect(sessionAgedOut(nowish() - 60)).toBeFalsy();
  });

  it('refuses a login that has been rolling for longer than the ceiling', () => {
    // Rotation on its own never ends: without this, a token stolen once could
    // be refreshed forward indefinitely.
    expect(sessionAgedOut(nowish() - MAX_SESSION_SECONDS - 1)).toBeTruthy();
  });

  it('treats a token minted before ath existed as not aged out', () => {
    // Old tokens still in the wild must not all 401 at once on deploy.
    expect(sessionAgedOut(null)).toBeFalsy();
    expect(sessionAgedOut(undefined)).toBeFalsy();
  });

  it('never mints a refresh token that outlives its session', async () => {
    // An hour before the ceiling, a 12h refresh token would outlive the login
    // it belongs to and make the ceiling advisory.
    const ath = nowish() - MAX_SESSION_SECONDS + 3600;
    const token = await createRefreshToken('ramith', newSessionId(), ath);
    const claims = await verifyToken(token, TOKEN_TYPE_REFRESH);
    expect(claims.exp <= ath + MAX_SESSION_SECONDS + 2).toBeTruthy();
  });

  it('refuses an access token from a session past its ceiling', async () => {
    const aged = nowish() - MAX_SESSION_SECONDS - 10;
    const { accessToken } = await createTokenPair('ramith', newSessionId(), aged);
    // The signature is fine and exp is in the future; the ceiling is what stops it.
    expect(await verifyToken(accessToken, TOKEN_TYPE_ACCESS)).toBeTruthy();
    expect(await verifySessionToken(accessToken)).toBeNull();
  });

  it('carries ath unchanged through a rotation', async () => {
    const first = await createTokenPair('ramith');
    const rotated = await createTokenPair('ramith', first.sid, first.ath);
    const a = await verifyToken(first.accessToken, TOKEN_TYPE_ACCESS);
    const b = await verifyToken(rotated.accessToken, TOKEN_TYPE_ACCESS);
    expect(b.ath).toBe(a.ath);
    expect(b.sid).toBe(a.sid);
  });
});

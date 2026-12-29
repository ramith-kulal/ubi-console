import { cookies, headers } from 'next/headers';
import {
  accessCookieOptions,
  createTokenPair,
  refreshCookieOptions,
  requestIsHttps,
} from '@/lib/auth';
import { verifyCredentials } from '@/lib/session-server';
import {
  attemptsRemaining,
  clientIp,
  createState,
  keysFor,
  recordFailure,
  recordSuccess,
  retryAfterMs,
} from '@/lib/login-throttle';

export const runtime = 'nodejs';

/**
 * Failure counters, held off globalThis so that Next's dev-mode module
 * re-evaluation does not hand an attacker a fresh budget on every file save.
 */
const THROTTLE_KEY = Symbol.for('ubi-ops.login-throttle');
function throttleState() {
  if (!globalThis[THROTTLE_KEY]) globalThis[THROTTLE_KEY] = createState();
  return globalThis[THROTTLE_KEY];
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Malformed request body' }, { status: 400 });
  }

  const { username, password } = body || {};

  const state = throttleState();
  const keys = keysFor(username, clientIp(headers()));

  /*
   * Checked BEFORE verifyCredentials, which is the point: bcrypt at cost 10
   * is the expensive part of a guess, and refusing here means a locked-out
   * attacker cannot spend the server's CPU either. It also means the lock
   * costs the same whether or not the account exists, so the 429 does not
   * become a way to enumerate usernames.
   */
  const wait = retryAfterMs(state, keys);
  if (wait > 0) {
    const seconds = Math.ceil(wait / 1000);
    console.log(`[auth] throttled login attempt for ${keys.join(' ')} — ${seconds}s remaining`);
    return Response.json(
      {
        error: `Too many failed attempts. Try again in ${seconds}s.`,
        code: 'LOGIN_THROTTLED',
        retryAfterSeconds: seconds,
      },
      { status: 429, headers: { 'retry-after': String(seconds) } }
    );
  }

  const who = await verifyCredentials(username, password);

  if (!who) {
    const next = recordFailure(state, keys);
    const left = attemptsRemaining(state, keys);
    console.log(
      `[auth] failed login attempt for username=${JSON.stringify(username)} ` +
        `(${left} before lockout${next > 0 ? `, now locked ${Math.ceil(next / 1000)}s` : ''})`
    );
    // Still one message for "no such user" and "wrong password" — and the
    // same message whether or not this failure happened to trip the lock, so
    // the response body never confirms a username is real.
    return Response.json({ error: 'Invalid username or password' }, { status: 401 });
  }

  recordSuccess(state, keys);

  // One session id across both tokens, so logout can kill the pair with a
  // single revocation entry instead of having to catch each token separately.
  // ath (auth time) is stamped here and carried unchanged through every later
  // rotation — it is what makes MAX_SESSION_SECONDS a ceiling on the login
  // rather than on each individual token.
  const { sid, accessToken, refreshToken } = await createTokenPair(who);

  // Secure is set from the scheme the browser actually used, so cookies
  // issued over the HTTPS domain carry it and ones issued through the plain
  // loopback tunnel do not. Nothing to configure, nothing to forget.
  const https = requestIsHttps(headers());
  const jar = cookies();
  const access = accessCookieOptions(https);
  const refresh = refreshCookieOptions(https);
  jar.set(access.name, accessToken, access);
  jar.set(refresh.name, refreshToken, refresh);

  // The sid, not the token: enough to tie a logout or an incident back to this
  // login, useless to anyone who reads the log.
  console.log(`[auth] login ok user=${who} sid=${sid}`);
  return Response.json({ ok: true, username: who });
}

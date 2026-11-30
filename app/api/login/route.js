import { cookies } from 'next/headers';
import { accessCookieOptions, createTokenPair, refreshCookieOptions } from '@/lib/auth';
import { verifyCredentials } from '@/lib/session-server';

export const runtime = 'nodejs';

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Malformed request body' }, { status: 400 });
  }

  const { username, password } = body || {};
  const who = await verifyCredentials(username, password);

  if (!who) {
    console.log(`[auth] failed login attempt for username=${JSON.stringify(username)}`);
    // One message for both "no such user" and "wrong password".
    return Response.json({ error: 'Invalid username or password' }, { status: 401 });
  }

  // One session id across both tokens, so logout can kill the pair with a
  // single revocation entry instead of having to catch each token separately.
  // ath (auth time) is stamped here and carried unchanged through every later
  // rotation — it is what makes MAX_SESSION_SECONDS a ceiling on the login
  // rather than on each individual token.
  const { sid, accessToken, refreshToken } = await createTokenPair(who);

  const jar = cookies();
  const access = accessCookieOptions();
  const refresh = refreshCookieOptions();
  jar.set(access.name, accessToken, access);
  jar.set(refresh.name, refreshToken, refresh);

  // The sid, not the token: enough to tie a logout or an incident back to this
  // login, useless to anyone who reads the log.
  console.log(`[auth] login ok user=${who} sid=${sid}`);
  return Response.json({ ok: true, username: who });
}

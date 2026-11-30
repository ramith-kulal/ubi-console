/**
 * session-server.js — Node-runtime session helpers.
 *
 * Split from lib/auth.js because this file touches `fs` and `bcryptjs` (the
 * users.json credential store), which cannot run in the Edge middleware.
 */

import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { ACCESS_COOKIE, verifySessionToken } from './auth.js';
import { isRevoked } from './token-revocation.js';

const USERS_PATH = path.join(process.cwd(), 'users.json');

function readUsers() {
  if (!fs.existsSync(USERS_PATH)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(USERS_PATH, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('[auth] users.json is unreadable/corrupt:', err.message);
    return [];
  }
}

/**
 * Does this account still exist?
 *
 * Checked on every refresh. Without it, removing an operator from users.json
 * does nothing to the sessions they already hold — rotation would keep minting
 * them tokens for as long as they cared to ask.
 */
export function userExists(username) {
  if (typeof username !== 'string' || !username) return false;
  return readUsers().some((u) => u && u.username === username);
}

/**
 * Verify a username/password pair. Returns the username on success, else null.
 * Runs a bcrypt comparison even when the user does not exist so that a missing
 * account and a wrong password take comparable time.
 */
export async function verifyCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return null;
  const users = readUsers();
  const found = users.find((u) => u && u.username === username);
  const hash =
    (found && found.passwordHash) ||
    // Cost-10 hash of a value no one can supply; result is discarded.
    '$2a$10$0000000000000000000000000000000000000000000000000000';

  let ok = false;
  try {
    ok = await bcrypt.compare(password, hash);
  } catch {
    ok = false;
  }

  /*
   * The reason, in the SERVER log only — the caller still tells the browser one
   * message for both cases, so this leaks nothing to an attacker.
   *
   * "failed login attempt" on its own cannot distinguish a typo from an account
   * that was written to a different users.json than the one being read, and
   * those have completely different fixes. The path is printed because that is
   * the thing most likely to be wrong.
   */
  if (!ok) {
    console.log(
      found
        ? `[auth] password mismatch for existing user "${found.username}"`
        : `[auth] no such account in ${USERS_PATH} ` +
          `(known: ${users.map((u) => u.username).join(', ') || 'none'})`
    );
  }

  return ok && found ? found.username : null;
}

/**
 * Current session from the request cookie, or null.
 *
 * This is where revocation is enforced, and it is the only place that can be:
 * middleware.js runs in the Edge runtime and cannot read the revocation list
 * off disk, so it verifies the signature and expiry and nothing more. Every API
 * route reaches the database through requireSession() below, and the root
 * layout renders the shell from this, so a revoked session can still get a
 * redirect decision out of the middleware but cannot read a row or draw a page.
 */
export async function getSession() {
  const token = cookies().get(ACCESS_COOKIE)?.value;
  const claims = await verifySessionToken(token);
  if (!claims) return null;

  if (isRevoked({ sid: claims.sid, jti: claims.jti })) {
    console.log(`[auth] refused a revoked token for user=${claims.username}`);
    return null;
  }

  return claims;
}

/**
 * Session or a 401 Response. Every API route that touches the DB or the
 * filesystem calls this — middleware is defence in depth, not the only gate.
 */
export async function requireSession() {
  const session = await getSession();
  if (!session) {
    return {
      session: null,
      response: new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
    };
  }
  return { session, response: null };
}

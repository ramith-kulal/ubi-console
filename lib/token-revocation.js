/**
 * token-revocation.js — what makes logout mean something.
 *
 * A JWT is a bearer token: once signed, it is valid until it expires, and
 * nothing the server does afterwards changes that. Deleting the cookie logs out
 * the browser in front of you; it does not touch a copy someone took from a
 * shared machine or a proxy log. This is the list that does.
 *
 * Three buckets:
 *
 *   sids  — whole sessions. Written on logout, and on refresh-token reuse. The
 *           access token, the refresh token and anything later minted from that
 *           login all stop verifying at once. Pruned once expired.
 *   jtis  — individual tokens. Written when a refresh token is spent, so it
 *           cannot be spent twice. Pruned once expired.
 *   spent — WHEN each refresh token was spent, kept only for a short grace
 *           window. This is what tells a second browser tab apart from a second
 *           party; see REFRESH_RACE_GRACE_SECONDS.
 *
 * Entries are pruned once the token they refer to would have expired on its
 * own: after that the entry protects nothing, and an unbounded denylist on a
 * long-lived box is its own problem.
 *
 * NODE ONLY. middleware.js runs in the Edge runtime and cannot read this file,
 * which is why revocation is enforced in lib/session-server.js — the path every
 * API route and the root layout already take — and the middleware is left as a
 * signature-and-expiry gate.
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * How long after a refresh token is spent a replay counts as a race rather
 * than as theft.
 *
 * Two tabs opened together both refresh on mount, both read the same cookie,
 * and the second arrives with a token the first has already spent. That is not
 * an attack, it is a browser sharing a cookie jar — and revoking the session
 * over it would log someone out for opening a second tab. Outside this window a
 * replay is genuinely suspicious, because the legitimate client was handed a
 * newer token long ago and has no reason to still be holding this one.
 */
export const REFRESH_RACE_GRACE_SECONDS = 30;

/**
 * Resolved per call, not once at import.
 *
 * ESM hoists imports, so a test that sets OPS_REVOCATION_PATH at the top of its
 * own module body is already too late — this module has been evaluated by then.
 * Reading the env inside a function is what makes the seam work, and is the
 * same shape lib/bypass.js uses for BYPASS_AUDIT_PATH.
 */
function storePath() {
  return process.env.OPS_REVOCATION_PATH || path.join(process.cwd(), 'data', 'revoked-tokens.json');
}

/** { sids: {id: exp}, jtis: {id: exp}, spent: {id: spentAtEpoch} } */
let cache = null;

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

function emptyStore() {
  return { sids: {}, jtis: {}, spent: {} };
}

/**
 * Drop entries that no longer protect anything.
 *
 * `sids` and `jtis` hold an EXPIRY and are dropped once it passes. `spent`
 * holds the moment a token was used and is dropped once the grace window
 * closes — the opposite comparison, which is exactly why it is a separate
 * bucket rather than another entry in the same map.
 */
function prune(store) {
  const now = nowSeconds();

  for (const bucket of ['sids', 'jtis']) {
    for (const [key, exp] of Object.entries(store[bucket])) {
      if (!exp || exp <= now) delete store[bucket][key];
    }
  }

  for (const [key, spentAt] of Object.entries(store.spent)) {
    if (!spentAt || now - spentAt > REFRESH_RACE_GRACE_SECONDS) delete store.spent[key];
  }
}

/**
 * Load the list, or start an empty one.
 *
 * A corrupt or unreadable file FAILS OPEN — it is treated as "nothing is
 * revoked" and shouted about in the log. This is a deliberate trade worth
 * stating plainly: failing closed would mean a single bad byte locks every
 * operator out of the console with no way back except an SSH session, while
 * failing open means a logged-out session may survive until its token expires
 * on its own. The access token's two-hour life is what makes that survivable.
 */
function load() {
  if (cache) return cache;

  try {
    const parsed = JSON.parse(fs.readFileSync(storePath(), 'utf8'));
    const pick = (key) =>
      parsed && typeof parsed[key] === 'object' && parsed[key] ? parsed[key] : {};
    cache = { sids: pick('sids'), jtis: pick('jtis'), spent: pick('spent') };
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error(
        `[auth] revocation list unreadable (${err.message}) — treating every token as ` +
          'NOT revoked. Logged-out sessions may stay valid until they expire. ' +
          `Delete ${storePath()} to reset it.`
      );
    }
    cache = emptyStore();
  }

  prune(cache);
  return cache;
}

/**
 * Write atomically.
 *
 * Temp file plus rename, because a half-written revocation list that fails to
 * parse becomes the fail-open case above — and it would do so silently at the
 * next restart, long after the write that caused it.
 */
function persist(store) {
  try {
    const target = storePath();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const tmp = `${target}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(store, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, target);
  } catch (err) {
    // Worth knowing about, but not worth failing the logout the operator asked
    // for: the cookies are cleared either way.
    console.error(`[auth] could not persist revocation list: ${err.message}`);
  }
}

/** Revoke an entire session — both of its tokens, and any minted later. */
export function revokeSession(sid, expEpochSeconds) {
  if (!sid) return;
  const store = load();
  const until = Number(expEpochSeconds) || nowSeconds() + 12 * 60 * 60;
  // Never shorten an existing entry: a later token on the same sid may outlive
  // the one that triggered this.
  store.sids[sid] = Math.max(store.sids[sid] || 0, until);
  prune(store);
  persist(store);
}

/**
 * Revoke one token by its id — used when a refresh token is spent.
 *
 * The moment it was spent is recorded alongside, so a replay arriving seconds
 * later can be told apart from one arriving an hour later.
 */
export function revokeJti(jti, expEpochSeconds) {
  if (!jti) return;
  const store = load();
  const now = nowSeconds();
  const until = Number(expEpochSeconds) || now + 12 * 60 * 60;
  store.jtis[jti] = Math.max(store.jtis[jti] || 0, until);
  store.spent[jti] = now;
  prune(store);
  persist(store);
}

/** True if this session or this specific token has been revoked. */
export function isRevoked({ sid, jti } = {}) {
  const store = load();
  const now = nowSeconds();
  if (sid && store.sids[sid] && store.sids[sid] > now) return true;
  if (jti && store.jtis[jti] && store.jtis[jti] > now) return true;
  return false;
}

/**
 * True if this refresh token was spent within the grace window — i.e. this
 * replay is almost certainly a second tab, not a second party.
 */
export function wasSpentRecently(jti, graceSeconds = REFRESH_RACE_GRACE_SECONDS) {
  if (!jti) return false;
  const spentAt = load().spent[jti];
  if (!spentAt) return false;
  return nowSeconds() - spentAt <= graceSeconds;
}

/** Test seam: forget the in-memory copy so the next read comes from disk. */
export function resetRevocationCache() {
  cache = null;
}

/** Test/ops seam: what the list currently holds. */
export function revocationSnapshot() {
  const store = load();
  return {
    sessions: Object.keys(store.sids).length,
    tokens: Object.keys(store.jtis).length,
    recentlySpent: Object.keys(store.spent).length,
  };
}

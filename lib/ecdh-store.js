/**
 * ecdh-store.js — the derived AES keys, held in memory only.
 *
 * NOT persisted, and that is the design rather than a shortcut. These keys are
 * ephemeral by construction: writing them to disk would hand anyone who reads
 * the box's filesystem the ability to decrypt captured payloads, which is the
 * exact property ephemeral key agreement exists to deny. A restart drops every
 * key, the next request gets a "session expired" and the client performs a new
 * handshake — the correct outcome, and cheap.
 *
 * ── Binding, and how this differs from ubi-backend ─────────────────────────
 *
 * The backend lets the client pick its own `sessionId`, which means the id is
 * guessable and one caller's crypto session is not tied to one caller. Here the
 * SERVER mints the id from a CSPRNG and records which logged-in session (`sid`
 * from the JWT) it belongs to. A handshake therefore cannot be borrowed: a key
 * only resolves for the login that created it.
 *
 * The map is hung off globalThis so Next's dev-mode hot reload, which re-
 * evaluates modules, does not quietly strand every live session behind a fresh
 * empty Map on each save.
 */

import crypto from 'node:crypto';

/** One hour, matching ubi-backend's ECDH.SESSION_TTL_MS. */
export const SESSION_TTL_MS = 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

const GLOBAL_KEY = Symbol.for('ubi-ops.ecdh-store');

function store() {
  if (!globalThis[GLOBAL_KEY]) {
    globalThis[GLOBAL_KEY] = { sessions: new Map(), sweeper: null };
  }
  return globalThis[GLOBAL_KEY];
}

/** Drop everything past its expiry. Cheap: this map holds one entry per tab. */
function sweep() {
  const { sessions } = store();
  const now = Date.now();
  for (const [id, entry] of sessions) {
    if (entry.expiresAt <= now) sessions.delete(id);
  }
}

function ensureSweeper() {
  const s = store();
  if (s.sweeper) return;
  s.sweeper = setInterval(sweep, CLEANUP_INTERVAL_MS);
  // Never hold the process open just to tidy a cache.
  if (typeof s.sweeper.unref === 'function') s.sweeper.unref();
}

/**
 * Record a derived key and return the id the client should quote.
 *
 * 32 random bytes, from a CSPRNG: the id is a capability. Anything guessable
 * would let one browser name another's crypto session, and the ownership check
 * in `getSessionKey` would be the only thing left standing.
 */
export function createSession(aesKey, ownerSid) {
  ensureSweeper();
  sweep();

  const sessionId = crypto.randomBytes(32).toString('hex');
  store().sessions.set(sessionId, {
    aesKey,
    ownerSid: ownerSid || null,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });

  return { sessionId, expiresInMs: SESSION_TTL_MS };
}

/**
 * The key for an id, or null.
 *
 * `ownerSid` must match the login that created the session. Returning null
 * rather than throwing keeps the caller's error path to one branch: everything
 * that is not a usable key — unknown, expired, or somebody else's — is the same
 * answer, and the same "re-handshake" response to the client.
 */
export function getSessionKey(sessionId, ownerSid) {
  if (!sessionId) return null;

  const entry = store().sessions.get(sessionId);
  if (!entry) return null;

  if (entry.expiresAt <= Date.now()) {
    store().sessions.delete(sessionId);
    return null;
  }

  if (entry.ownerSid && entry.ownerSid !== ownerSid) {
    console.error('[ecdh] session id presented by a different login — refusing');
    return null;
  }

  return entry.aesKey;
}

/** Drop every crypto session belonging to a login. Called on logout. */
export function dropSessionsFor(ownerSid) {
  if (!ownerSid) return 0;
  const { sessions } = store();
  let dropped = 0;
  for (const [id, entry] of sessions) {
    if (entry.ownerSid === ownerSid) {
      sessions.delete(id);
      dropped += 1;
    }
  }
  return dropped;
}

/** Test seam. */
export function clearAllSessions() {
  store().sessions.clear();
}

/** Test/ops seam. */
export function sessionCount() {
  sweep();
  return store().sessions.size;
}

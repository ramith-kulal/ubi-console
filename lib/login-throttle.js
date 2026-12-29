/**
 * login-throttle.js — slow down password guessing.
 *
 * WHY THIS EXISTS
 *
 * /api/login had no limit of any kind: an attacker could post credentials as
 * fast as the box would answer, forever. bcrypt at cost 10 is roughly 100ms,
 * so a single connection gets ~10 guesses a second and ten connections get
 * ~100 — which is a realistic dictionary attack against any password a human
 * chose. The accounts here reach Aadhaar, PAN and credit data and can run
 * shell commands on the deploy targets, so the password is the whole fence.
 *
 * WHAT IT DOES
 *
 * Counts consecutive failures per key and refuses to let the attempt reach
 * bcrypt at all once the count passes a threshold, with a delay that grows
 * each time. Success clears the counter.
 *
 * Two keys are tracked per attempt and the LONGER lock wins:
 *
 *   user:<name>  stops one account being ground down from many addresses
 *   ip:<addr>    stops one address working through a list of usernames
 *
 * Locking by username alone is a denial-of-service against the real operator;
 * locking by address alone is useless behind a proxy or a NAT. Together, an
 * attacker has to be slow in both dimensions, and a locked-out operator can
 * still get in from a different machine within one window.
 *
 * WHAT IT IS NOT
 *
 * In-process memory. A restart clears it, and a second instance would have its
 * own copy. For a single-instance internal console that is the right trade --
 * a shared store means Redis, and Redis means another service to run, secure
 * and watch. If this is ever run behind a load balancer with more than one
 * node, this file is the thing to move into a shared store.
 *
 * Pure functions, so the policy can be tested without waiting out real clock
 * time; the caller owns the state object.
 */

/** Failures allowed before anything is thrown away. */
export const FREE_ATTEMPTS = 5;

/** How long a lock lasts, by how many times this key has already been locked. */
export const LOCK_LADDER_MS = [
  30 * 1000, //  6th failure:  30s
  2 * 60 * 1000, //  7th:          2m
  10 * 60 * 1000, //  8th:         10m
  30 * 60 * 1000, //  9th:         30m
  60 * 60 * 1000, // 10th onward:   1h
];

/**
 * A key with no failures for this long is forgotten entirely.
 *
 * Without it, five typos spread over a year would eventually lock someone out
 * on a sixth. The counter is meant to describe an attack in progress, not a
 * permanent record of every mistake an operator has made.
 *
 * It MUST be longer than the top rung of the ladder, and that is not a
 * detail. At one hour it exactly equalled the longest lock, so sitting out
 * that lock also aged the record out -- an attacker who waited got a clean
 * slate and the top of the ladder could never be reached a second time. Six
 * hours leaves the ladder intact while still forgetting a real operator's bad
 * afternoon by the next morning.
 */
export const DECAY_MS = 6 * 60 * 60 * 1000;

export function createState() {
  return new Map();
}

function entryFor(state, key, now) {
  const found = state.get(key);
  if (!found) return null;
  // Expired both as a lock and as a counter: treat the key as new.
  if (found.lockedUntil <= now && now - found.lastFailureAt > DECAY_MS) {
    state.delete(key);
    return null;
  }
  return found;
}

/**
 * How long this key must wait, in ms. 0 means it may proceed.
 *
 * Takes the maximum across keys rather than the first hit: if the address is
 * clear but the account is locked, the account's lock is the answer.
 */
export function retryAfterMs(state, keys, now = Date.now()) {
  let worst = 0;
  for (const key of keys) {
    const entry = entryFor(state, key, now);
    if (entry && entry.lockedUntil > now) {
      worst = Math.max(worst, entry.lockedUntil - now);
    }
  }
  return worst;
}

/**
 * Record a failed attempt against every key and return the new wait.
 *
 * The lock is applied to each key independently, so one address failing on
 * ten different usernames locks the address long before any one account is
 * anywhere near its own threshold.
 */
export function recordFailure(state, keys, now = Date.now()) {
  for (const key of keys) {
    const entry = entryFor(state, key, now) || {
      failures: 0,
      locks: 0,
      lockedUntil: 0,
      lastFailureAt: now,
    };

    entry.failures += 1;
    entry.lastFailureAt = now;

    if (entry.failures > FREE_ATTEMPTS) {
      const step = Math.min(entry.locks, LOCK_LADDER_MS.length - 1);
      entry.lockedUntil = now + LOCK_LADDER_MS[step];
      entry.locks += 1;
    }

    state.set(key, entry);
  }

  return retryAfterMs(state, keys, now);
}

/** A correct password clears the slate for these keys. */
export function recordSuccess(state, keys) {
  for (const key of keys) state.delete(key);
}

/** Attempts left before the next lock; for the log, not for the response. */
export function attemptsRemaining(state, keys, now = Date.now()) {
  let fewest = FREE_ATTEMPTS;
  for (const key of keys) {
    const entry = entryFor(state, key, now);
    if (entry) fewest = Math.min(fewest, Math.max(0, FREE_ATTEMPTS - entry.failures));
  }
  return fewest;
}

/**
 * The keys an attempt is counted against.
 *
 * The username is lowercased and length-capped so that `ADMIN`, `admin` and a
 * 10 KB string cannot each get their own fresh budget of free attempts.
 */
export function keysFor(username, ip) {
  const keys = [];
  const name = String(username || '').trim().toLowerCase().slice(0, 64);
  if (name) keys.push(`user:${name}`);
  if (ip) keys.push(`ip:${ip}`);
  // Nothing identifiable at all still gets counted, or sending an empty
  // username would be an unlimited oracle.
  return keys.length ? keys : ['anon'];
}

/**
 * The client address, from the proxy headers this app actually sits behind.
 *
 * X-Forwarded-For is client-controllable when nothing overwrites it, so a
 * forged value can shed an ip: lock. That is survivable and deliberate: the
 * user: key is not forgeable, and it is the one protecting the account. The
 * Apache vhost in front sets X-Forwarded-For itself, which makes the header
 * trustworthy in the deployment that matters.
 */
export function clientIp(headers) {
  const forwarded = headers.get('x-forwarded-for') || '';
  const first = forwarded.split(',')[0].trim();
  return first || headers.get('x-real-ip') || null;
}

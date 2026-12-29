/**
 * login-throttle.test.js — the policy that stands between a password and a
 * dictionary.
 *
 * Time is passed in rather than waited out, so the whole lockout ladder --
 * which runs to an hour -- is exercised in milliseconds.
 */

import { describe, it, expect } from './harness.js';
import {
  DECAY_MS,
  FREE_ATTEMPTS,
  LOCK_LADDER_MS,
  attemptsRemaining,
  clientIp,
  createState,
  keysFor,
  recordFailure,
  recordSuccess,
  retryAfterMs,
} from '../lib/login-throttle.js';

const T0 = 1_700_000_000_000;

describe('login throttle: the basic budget', () => {
  it('lets a human get it wrong a few times', () => {
    const state = createState();
    const keys = keysFor('ops', '10.0.0.1');
    for (let i = 0; i < FREE_ATTEMPTS; i += 1) {
      recordFailure(state, keys, T0);
      expect(retryAfterMs(state, keys, T0)).toBe(0);
    }
  });

  it('locks on the attempt after the budget runs out', () => {
    const state = createState();
    const keys = keysFor('ops', '10.0.0.1');
    for (let i = 0; i < FREE_ATTEMPTS; i += 1) recordFailure(state, keys, T0);
    expect(recordFailure(state, keys, T0)).toBe(LOCK_LADDER_MS[0]);
  });

  it('lengthens the lock each time it is tripped', () => {
    const state = createState();
    const keys = keysFor('ops', '10.0.0.1');
    for (let i = 0; i < FREE_ATTEMPTS; i += 1) recordFailure(state, keys, T0);

    let now = T0;
    for (const expected of LOCK_LADDER_MS) {
      expect(recordFailure(state, keys, now)).toBe(expected);
      now += expected + 1; // wait the lock out, then get it wrong again
    }
    // The ladder stops climbing rather than growing without bound.
    expect(recordFailure(state, keys, now)).toBe(LOCK_LADDER_MS[LOCK_LADDER_MS.length - 1]);
  });

  it('expires the lock when the time is served', () => {
    const state = createState();
    const keys = keysFor('ops', '10.0.0.1');
    for (let i = 0; i <= FREE_ATTEMPTS; i += 1) recordFailure(state, keys, T0);
    expect(retryAfterMs(state, keys, T0 + LOCK_LADDER_MS[0] - 1)).toBe(1);
    expect(retryAfterMs(state, keys, T0 + LOCK_LADDER_MS[0])).toBe(0);
  });

  it('clears everything on a correct password', () => {
    const state = createState();
    const keys = keysFor('ops', '10.0.0.1');
    for (let i = 0; i <= FREE_ATTEMPTS; i += 1) recordFailure(state, keys, T0);
    recordSuccess(state, keys);
    expect(retryAfterMs(state, keys, T0)).toBe(0);
    expect(attemptsRemaining(state, keys, T0)).toBe(FREE_ATTEMPTS);
  });

  it('forgets a key that has been quiet for long enough', () => {
    // Five typos spread over a year must not lock someone out on the sixth.
    const state = createState();
    const keys = keysFor('ops', '10.0.0.1');
    for (let i = 0; i < FREE_ATTEMPTS; i += 1) recordFailure(state, keys, T0);
    expect(recordFailure(state, keys, T0 + DECAY_MS + 1)).toBe(0);
  });
});

describe('login throttle: the two keys', () => {
  it('locks an account that is attacked from many addresses', () => {
    // Each attempt comes from a new address, so the ip: key never accumulates
    // anything. The account still has to be protected.
    const state = createState();
    for (let i = 0; i <= FREE_ATTEMPTS; i += 1) {
      recordFailure(state, keysFor('ops', `10.0.0.${i}`), T0);
    }
    expect(retryAfterMs(state, keysFor('ops', '10.0.0.99'), T0)).toBe(LOCK_LADDER_MS[0]);
  });

  it('locks an address that is working through a list of usernames', () => {
    // Mirror image: a different username every time, so no account key builds
    // up. The address has to be stopped on its own.
    const state = createState();
    for (let i = 0; i <= FREE_ATTEMPTS; i += 1) {
      recordFailure(state, keysFor(`user${i}`, '10.0.0.1'), T0);
    }
    expect(retryAfterMs(state, keysFor('brand-new-name', '10.0.0.1'), T0)).toBe(LOCK_LADDER_MS[0]);
  });

  it('leaves an untouched account reachable from an untouched address', () => {
    // The lock must not become a denial of service against everyone else.
    const state = createState();
    for (let i = 0; i <= FREE_ATTEMPTS; i += 1) recordFailure(state, keysFor('ops', '10.0.0.1'), T0);
    expect(retryAfterMs(state, keysFor('someone-else', '10.0.0.2'), T0)).toBe(0);
  });

  it('takes the longer of the two locks', () => {
    const state = createState();
    // Lock the account hard (two rounds), the address lightly (one round).
    const opsKeys = ['user:ops'];
    for (let i = 0; i <= FREE_ATTEMPTS; i += 1) recordFailure(state, opsKeys, T0);
    recordFailure(state, opsKeys, T0 + LOCK_LADDER_MS[0] + 1);
    const ipKeys = ['ip:10.0.0.1'];
    for (let i = 0; i <= FREE_ATTEMPTS; i += 1) recordFailure(state, ipKeys, T0 + LOCK_LADDER_MS[0] + 1);

    const both = retryAfterMs(state, ['user:ops', 'ip:10.0.0.1'], T0 + LOCK_LADDER_MS[0] + 1);
    expect(both).toBe(LOCK_LADDER_MS[1]);
  });
});

describe('keysFor', () => {
  it('folds case and whitespace so one account is one budget', () => {
    // Otherwise `ADMIN`, `Admin` and ` admin ` would each get their own five
    // free guesses at the same account.
    expect(keysFor('  OPS  ', null)).toEqual(['user:ops']);
    expect(keysFor('ops', null)).toEqual(['user:ops']);
  });

  it('caps a runaway username instead of letting it mint new keys', () => {
    const [key] = keysFor('x'.repeat(5000), null);
    expect(key).toHaveLength('user:'.length + 64);
  });

  it('still counts an attempt that identifies nothing', () => {
    // An empty username with no address must not be an unlimited oracle.
    expect(keysFor('', null)).toEqual(['anon']);
  });
});

describe('clientIp', () => {
  const asHeaders = (map) => new Headers(map);

  it('takes the original client from a forwarding chain', () => {
    expect(clientIp(asHeaders({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))).toBe('203.0.113.9');
  });

  it('falls back to x-real-ip, then to nothing', () => {
    expect(clientIp(asHeaders({ 'x-real-ip': '203.0.113.9' }))).toBe('203.0.113.9');
    expect(clientIp(asHeaders({}))).toBeNull();
  });
});

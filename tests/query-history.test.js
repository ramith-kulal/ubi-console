/**
 * query-history.test.js — the session's statement log.
 *
 * Two properties carry the feature: a re-run must not flood the list, and a
 * corrupt store must not take the screen down with it. Both are tested here
 * because both only show up with real use.
 */

import { describe, it, expect } from './harness.js';
import {
  HISTORY_LIMIT,
  makeEntry,
  pushEntry,
  removeEntry,
  serialize,
  deserialize,
  relativeTime,
  oneLine,
} from '../lib/query-history.js';

describe('pushEntry', () => {
  it('puts the newest statement first', () => {
    let history = [];
    history = pushEntry(history, makeEntry({ sql: 'SELECT 1' }));
    history = pushEntry(history, makeEntry({ sql: 'SELECT 2' }));
    expect(history.map((e) => e.sql)).toEqual(['SELECT 2', 'SELECT 1']);
  });

  it('replaces the previous record when the same statement is run again', () => {
    // Tweak-and-rerun is the normal way to use this screen; without this the
    // list is twenty copies of one query and the earlier work scrolls away.
    let history = [];
    history = pushEntry(history, makeEntry({ sql: 'SELECT 1', rowCount: 3 }));
    history = pushEntry(history, makeEntry({ sql: 'SELECT 1', rowCount: 7 }));
    expect(history).toHaveLength(1);
    expect(history[0].rowCount).toBe(7);
  });

  it('keeps both halves of an A, B, A sequence', () => {
    // Only the immediately-previous entry is compared: going back to an
    // earlier query after trying something else is real information.
    let history = [];
    history = pushEntry(history, makeEntry({ sql: 'A' }));
    history = pushEntry(history, makeEntry({ sql: 'B' }));
    history = pushEntry(history, makeEntry({ sql: 'A' }));
    expect(history.map((e) => e.sql)).toEqual(['A', 'B', 'A']);
  });

  it('caps the list so a long session cannot grow without bound', () => {
    let history = [];
    for (let i = 0; i < HISTORY_LIMIT + 20; i += 1) {
      history = pushEntry(history, makeEntry({ sql: `SELECT ${i}` }));
    }
    expect(history).toHaveLength(HISTORY_LIMIT);
    expect(history[0].sql).toBe(`SELECT ${HISTORY_LIMIT + 19}`);
  });

  it('ignores an entry with no statement in it', () => {
    const history = [makeEntry({ sql: 'SELECT 1' })];
    expect(pushEntry(history, makeEntry({ sql: '   ' }))).toHaveLength(1);
    expect(pushEntry(history, null)).toHaveLength(1);
  });
});

describe('makeEntry', () => {
  it('records what a failed statement did, not just that it ran', () => {
    const entry = makeEntry({ sql: 'DELETE FROM T', ok: false, error: 'WHERE required' });
    expect(entry.ok).toBeFalsy();
    expect(entry.error).toBe('WHERE required');
  });

  it('normalises absent numbers to null rather than NaN', () => {
    const entry = makeEntry({ sql: 'SELECT 1', rowCount: undefined, elapsedMs: 'fast' });
    expect(entry.rowCount).toBeNull();
    expect(entry.elapsedMs).toBeNull();
  });

  it('truncates a runaway error message', () => {
    const entry = makeEntry({ sql: 'SELECT 1', ok: false, error: 'x'.repeat(5000) });
    expect(entry.error).toHaveLength(300);
  });
});

describe('deserialize', () => {
  it('round-trips a real history', () => {
    const history = [makeEntry({ sql: 'SELECT 1', type: 'SELECT', rowCount: 2, elapsedMs: 5 })];
    const back = deserialize(serialize(history));
    expect(back).toHaveLength(1);
    expect(back[0].sql).toBe('SELECT 1');
    expect(back[0].rowCount).toBe(2);
  });

  it('returns an empty history instead of throwing on junk', () => {
    // This parses whatever another tab or an older build left in storage, so
    // it validates rather than trusts. Degrading to "no history" is
    // survivable; throwing inside a render is not.
    expect(deserialize('{not json')).toEqual([]);
    expect(deserialize('"a string"')).toEqual([]);
    expect(deserialize(null)).toEqual([]);
    expect(deserialize('[1, null, {"sql": ""}, {"no": "sql"}]')).toEqual([]);
  });

  it('repairs an entry that is missing its optional fields', () => {
    const [entry] = deserialize('[{"sql":"SELECT 1"}]');
    expect(entry.sql).toBe('SELECT 1');
    expect(entry.ok).toBeTruthy();
    expect(typeof entry.id).toBe('string');
  });
});

describe('removeEntry', () => {
  it('drops only the entry asked for', () => {
    const a = makeEntry({ sql: 'A' });
    const b = makeEntry({ sql: 'B' });
    expect(removeEntry([a, b], a.id).map((e) => e.sql)).toEqual(['B']);
  });
});

describe('presentation helpers', () => {
  it('describes an age in the largest unit that still reads naturally', () => {
    const now = Date.parse('2026-12-28T12:00:00Z');
    expect(relativeTime(now - 10_000, now)).toBe('just now');
    expect(relativeTime(now - 300_000, now)).toBe('5m ago');
    expect(relativeTime(now - 7_200_000, now)).toBe('2h ago');
    expect(relativeTime(now - 172_800_000, now)).toBe('2d ago');
  });

  it('collapses a multi-line statement onto one line', () => {
    expect(oneLine('SELECT *\n  FROM T\n WHERE x = 1')).toBe('SELECT * FROM T WHERE x = 1');
  });

  it('truncates past the width the list can show', () => {
    expect(oneLine('x'.repeat(200), 20)).toHaveLength(20);
  });
});

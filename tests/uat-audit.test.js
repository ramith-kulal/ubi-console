/**
 * uat-audit.test.js — "who did what on UAT", and the two things that would
 * quietly ruin it:
 *   - the cap not holding, so the file grows without bound on a box nobody
 *     prunes;
 *   - the trail becoming a second copy of the Aadhaar data it is auditing.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const AUDIT_PATH = path.join(
  fs.mkdtempSync(path.join(os.tmpdir(), 'ubi-ops-uat-audit-')),
  'uat-audit.jsonl'
);
// Read lazily by auditPath(), so setting it here — after the imports have
// already been hoisted and evaluated — still takes effect.
process.env.UAT_AUDIT_PATH = AUDIT_PATH;

import { describe, it, expect } from './harness.js';
import {
  MAX_ENTRIES,
  isAudited,
  readUatAudit,
  recordUatOperation,
} from '../lib/uat-audit.js';

function reset() {
  try {
    fs.unlinkSync(AUDIT_PATH);
  } catch {
    /* first run */
  }
}

describe('uat audit: what counts as an operation', () => {
  it('records the operations that change something', () => {
    expect(isAudited(['plan'])).toBeTruthy();
    expect(isAudited(['execute'])).toBeTruthy();
  });

  it('leaves reads out, so clicking around cannot flush the window', () => {
    // A tester browsing generates dozens of these; at 200 entries they would
    // push every actual change off the end within an afternoon.
    expect(isAudited(['search'])).toBeFalsy();
    expect(isAudited(['data'])).toBeFalsy();
    expect(isAudited(['view-json'])).toBeFalsy();
    expect(isAudited(['config'])).toBeFalsy();
  });

  it('is not confused by an empty or odd path', () => {
    expect(isAudited([])).toBeFalsy();
    expect(isAudited(null)).toBeFalsy();
    expect(isAudited(undefined)).toBeFalsy();
  });
});

describe('uat audit: who did what', () => {
  it('records the operator and the action', async () => {
    reset();
    await recordUatOperation({
      op: 'execute',
      user: 'ramith',
      body: { action: 'delete-applicant', state: 'KARNATAKA', table: 'APPLICANTS_NEW_LOAN_CASES' },
      status: 200,
      ok: true,
      elapsedMs: 42,
    });

    const [entry] = await readUatAudit();
    expect(entry.user).toBe('ramith');
    expect(entry.op).toBe('execute');
    expect(entry.action).toBe('delete-applicant');
    expect(entry.state).toBe('KARNATAKA');
    expect(entry.ok).toBeTruthy();
  });

  it('tells two operators apart', async () => {
    reset();
    await recordUatOperation({ op: 'execute', user: 'ramith', body: { action: 'a' }, ok: true });
    await recordUatOperation({ op: 'execute', user: 'tester', body: { action: 'b' }, ok: true });

    const entries = await readUatAudit();
    expect(entries.map((e) => e.user).join(',')).toBe('tester,ramith');
  });

  it('returns newest first', async () => {
    reset();
    for (const action of ['first', 'second', 'third']) {
      await recordUatOperation({ op: 'execute', user: 'ramith', body: { action }, ok: true });
    }
    const entries = await readUatAudit();
    expect(entries[0].action).toBe('third');
    expect(entries[2].action).toBe('first');
  });

  it('records a refused change too — "they tried" is half the story', async () => {
    reset();
    await recordUatOperation({
      op: 'execute',
      user: 'tester',
      body: { action: 'delete-applicant' },
      status: 403,
      ok: false,
      error: 'not permitted',
    });

    const [entry] = await readUatAudit();
    expect(entry.ok).toBeFalsy();
    expect(entry.status).toBe(403);
    expect(entry.error).toContain('not permitted');
  });

  it('stamps a time that parses', async () => {
    reset();
    await recordUatOperation({ op: 'plan', user: 'ramith', body: {}, ok: true });
    const [entry] = await readUatAudit();
    expect(Number.isNaN(Date.parse(entry.at))).toBeFalsy();
  });

  it('is empty, not broken, before anything has happened', async () => {
    reset();
    expect(await readUatAudit()).toHaveLength(0);
  });
});

describe('uat audit: the cap holds', () => {
  it(`keeps only the last ${MAX_ENTRIES}`, async () => {
    reset();
    for (let i = 0; i < MAX_ENTRIES + 25; i += 1) {
      await recordUatOperation({ op: 'execute', user: 'ramith', body: { action: `op-${i}` }, ok: true });
    }

    const entries = await readUatAudit();
    expect(entries).toHaveLength(MAX_ENTRIES);
    // The newest survives and the oldest is gone.
    expect(entries[0].action).toBe(`op-${MAX_ENTRIES + 24}`);
    expect(entries.some((e) => e.action === 'op-0')).toBeFalsy();
  });

  it('holds the cap on disk, not just on the way out', async () => {
    // A file that keeps growing while the screen says "last 200" is a file
    // nobody prunes on a long-lived box.
    const lines = fs.readFileSync(AUDIT_PATH, 'utf8').split('\n').filter(Boolean);
    expect(lines.length).toBe(MAX_ENTRIES);
  });

  it('never returns more than the cap however much is asked for', async () => {
    expect(await readUatAudit(99999)).toHaveLength(MAX_ENTRIES);
  });
});

describe('uat audit: it must not become a copy of the data', () => {
  it('masks an Aadhaar search value', async () => {
    reset();
    await recordUatOperation({
      op: 'plan',
      user: 'ramith',
      body: { searchField: 'aadhar_details.aadharNo', searchValue: '123456789012' },
      ok: true,
    });

    const [entry] = await readUatAudit();
    expect(entry.searchValue).toBe('XXXXXXXX9012');

    const raw = fs.readFileSync(AUDIT_PATH, 'utf8');
    expect(raw.includes('123456789012')).toBeFalsy();
  });

  it('keeps only allowlisted fields, so a new backend field cannot leak in', async () => {
    reset();
    await recordUatOperation({
      op: 'execute',
      user: 'ramith',
      body: {
        action: 'set-app-status',
        // None of these are on the allowlist and none should survive.
        panNumber: 'ABCDE1234F',
        accountNumber: '1234567890123456',
        rows: [{ aadharNo: '999988887777' }],
      },
      ok: true,
    });

    const raw = fs.readFileSync(AUDIT_PATH, 'utf8');
    expect(raw.includes('ABCDE1234F')).toBeFalsy();
    expect(raw.includes('1234567890123456')).toBeFalsy();
    expect(raw.includes('999988887777')).toBeFalsy();

    const [entry] = await readUatAudit();
    expect(entry.action).toBe('set-app-status');
    expect(entry.panNumber === undefined).toBeTruthy();
  });

  it('does not fall over on a body that is not an object', async () => {
    reset();
    for (const body of [null, undefined, 'a string', 42]) {
      await recordUatOperation({ op: 'execute', user: 'ramith', body, ok: true });
    }
    expect(await readUatAudit()).toHaveLength(4);
  });
});

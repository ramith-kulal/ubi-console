/**
 * uat-audit.js — a rolling record of the last 200 operations against UAT.
 *
 * The console proxies every UAT operation, so it is the only place that sees
 * who asked for what. The upstream backend logs its own side, but nothing there
 * knows which console operator was behind a request — and the pm2 log on this
 * box rotates. "Who set that applicant back to loanRefNoGenerated, and when" is
 * a question that gets asked days later.
 *
 * ── What gets written ──────────────────────────────────────────────────────
 *
 * Only the operations that CHANGE something: `plan` and `execute`. Reads
 * (search, data, view-json, config) are left out on purpose — a tester clicking
 * around generates dozens of them, and with a 200-entry cap they would push
 * every actual change out of the window within an afternoon. AUDITED_OPS below
 * is the single place to change that.
 *
 * `plan` is kept alongside `execute` because it records intent: a change that
 * was previewed and then abandoned leaves no other trace, and "someone was
 * about to delete that row" is worth as much as "someone did".
 *
 * ── What does NOT get written ──────────────────────────────────────────────
 *
 * No request bodies and no response rows. The payloads here carry Aadhaar, PAN
 * and account numbers, and an audit trail that quietly becomes a second copy of
 * the data it is auditing is worse than no audit trail. Only named,
 * non-sensitive fields are kept, and any search value goes through the same
 * mask /api/ops uses.
 */

import fsp from 'node:fs/promises';
import path from 'node:path';
import { maskForLog } from './ops-actions.js';

/** How many entries are kept. The oldest fall off the end. */
export const MAX_ENTRIES = 200;

/**
 * The operations worth a permanent record: the ones that change something.
 * Add a path segment here and it starts being audited; nothing else to change.
 */
export const AUDITED_OPS = new Set(['plan', 'execute']);

/** Overridable so tests do not write to data/ — as lib/bypass.js does. */
function auditPath() {
  return process.env.UAT_AUDIT_PATH || path.join(process.cwd(), 'data', 'uat-audit.jsonl');
}

/** Is this proxy path one we keep a record of? */
export function isAudited(pathSegments) {
  if (!Array.isArray(pathSegments) || !pathSegments.length) return false;
  return AUDITED_OPS.has(pathSegments[pathSegments.length - 1]);
}

/**
 * The fields worth keeping from a request body.
 *
 * An allowlist, not a redaction pass. A denylist would mean every new field the
 * backend adds is logged in full until somebody notices it should not be.
 */
function safeDetails(body) {
  if (!body || typeof body !== 'object') return {};

  const out = {};
  for (const key of ['state', 'table', 'action', 'id', 'status', 'path', 'searchField']) {
    if (body[key] !== undefined && body[key] !== null) out[key] = String(body[key]).slice(0, 120);
  }
  if (body.searchValue !== undefined && body.searchValue !== null) {
    out.searchValue = maskForLog(body.searchField, body.searchValue);
  }
  return out;
}

/**
 * Record one operation.
 *
 * Never throws and never rejects: an unwritable audit file must not turn a
 * change that already happened upstream into an error on screen. A failure is
 * shouted into the console log instead, where it is at least visible.
 */
export async function recordUatOperation({
  op,
  user,
  body,
  context = null,
  status,
  ok,
  elapsedMs,
  error = null,
}) {
  const entry = {
    at: new Date().toISOString(),
    op,
    user: user || 'unknown',
    ok: Boolean(ok),
    status: status ?? null,
    elapsedMs: typeof elapsedMs === 'number' ? elapsedMs : null,
    ...safeDetails(body),
    // Context wins: on /execute the body is only a confirm token, and what was
    // actually done is known solely to the caller. Same allowlist either way.
    ...safeDetails(context),
  };
  if (error) entry.error = String(error).slice(0, 200);

  try {
    const file = auditPath();
    await fsp.mkdir(path.dirname(file), { recursive: true });
    await fsp.appendFile(file, `${JSON.stringify(entry)}\n`, 'utf8');
    await trim(file);
  } catch (err) {
    console.error('[uat-audit] append failed:', err.message);
  }

  return entry;
}

/**
 * Hold the file to MAX_ENTRIES.
 *
 * Rewritten rather than appended-forever because the cap is the point: this is
 * a window on recent activity, not an archive. At 200 short lines the file is a
 * few tens of KB, so rewriting it per operation costs nothing worth optimising
 * — and the alternative, trimming only occasionally, means the file on disk
 * disagrees with what the screen says is being kept.
 *
 * Written to a temp file and renamed, so a crash mid-write cannot leave a
 * half-line that breaks every later read.
 */
async function trim(file) {
  const text = await fsp.readFile(file, 'utf8');
  const lines = text.split('\n').filter(Boolean);
  if (lines.length <= MAX_ENTRIES) return;

  const kept = lines.slice(-MAX_ENTRIES).join('\n');
  const tmp = `${file}.${process.pid}.tmp`;
  await fsp.writeFile(tmp, `${kept}\n`, 'utf8');
  await fsp.rename(tmp, file);
}

/**
 * The recent operations, newest first.
 *
 * A line that will not parse is skipped rather than throwing: one bad entry
 * must not take the whole screen down with it.
 */
export async function readUatAudit(limit = MAX_ENTRIES) {
  let text;
  try {
    text = await fsp.readFile(auditPath(), 'utf8');
  } catch {
    return [];
  }

  const capped = Math.min(Math.max(Number(limit) || MAX_ENTRIES, 1), MAX_ENTRIES);

  return text
    .split('\n')
    .filter(Boolean)
    .slice(-capped)
    .reverse()
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

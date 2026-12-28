/**
 * query-history.js — the last statements this session ran.
 *
 * The gap it fills: you run a careful 6-line SELECT, run something else, and
 * the first one is gone. Retyping it is where WHERE clauses get dropped, and
 * on this console a dropped WHERE is the difference between reading a row and
 * rewriting a table. So every executed statement is kept with what it did.
 *
 * SESSION storage, not local. A statement on this app routinely contains the
 * thing it was looking up -- an account number, a PAN, an Aadhaar -- so the
 * history is as sensitive as the results it produced. Keeping it in
 * sessionStorage means it dies with the tab instead of sitting on the disk of
 * a shared ops laptop until someone clears it. Losing it on close is the
 * point, not a limitation.
 *
 * Pure functions here; the component owns the storage calls.
 */

export const HISTORY_LIMIT = 50;
export const HISTORY_KEY = 'ubi-ops:query-history';

/** Enough to tell two entries apart in a list; not used for anything else. */
function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Build one entry. Everything is normalised here so that nothing downstream
 * has to cope with a half-filled record.
 */
export function makeEntry({
  sql,
  type = null,
  risk = null,
  rowCount = null,
  elapsedMs = null,
  ok = true,
  error = null,
  at = Date.now(),
}) {
  return {
    id: makeId(),
    sql: String(sql || '').trim(),
    type: type || null,
    risk: risk || null,
    rowCount: Number.isFinite(rowCount) ? rowCount : null,
    elapsedMs: Number.isFinite(elapsedMs) ? elapsedMs : null,
    ok: Boolean(ok),
    error: error ? String(error).slice(0, 300) : null,
    at,
  };
}

/**
 * Add an entry, newest first.
 *
 * Re-running the identical statement replaces the previous record rather than
 * stacking another copy: someone tweaking a WHERE clause and hitting Run
 * repeatedly wants the list to stay readable, and the latest result is the
 * one that is true. Only the immediately-previous entry is compared, so an
 * A, B, A sequence still keeps both A's -- that order is real information.
 */
export function pushEntry(history, entry, limit = HISTORY_LIMIT) {
  const list = Array.isArray(history) ? history : [];
  if (!entry || !entry.sql) return list;
  const rest = list[0] && list[0].sql === entry.sql ? list.slice(1) : list;
  return [entry, ...rest].slice(0, limit);
}

export function removeEntry(history, id) {
  return (Array.isArray(history) ? history : []).filter((item) => item.id !== id);
}

export function serialize(history) {
  return JSON.stringify(Array.isArray(history) ? history : []);
}

/**
 * Read history back, discarding anything that does not look like an entry.
 *
 * This parses data that another tab, an older build, or a half-finished write
 * may have left behind, so it validates rather than trusts. A corrupt store
 * returns an empty history -- the feature degrades to "no history yet", which
 * is survivable, instead of throwing inside a render.
 */
export function deserialize(raw) {
  if (!raw) return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((item) => item && typeof item === 'object' && typeof item.sql === 'string' && item.sql)
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : makeId(),
      sql: item.sql,
      type: typeof item.type === 'string' ? item.type : null,
      risk: typeof item.risk === 'string' ? item.risk : null,
      rowCount: Number.isFinite(item.rowCount) ? item.rowCount : null,
      elapsedMs: Number.isFinite(item.elapsedMs) ? item.elapsedMs : null,
      ok: item.ok !== false,
      error: typeof item.error === 'string' ? item.error : null,
      at: Number.isFinite(item.at) ? item.at : Date.now(),
    }))
    .slice(0, HISTORY_LIMIT);
}

/** "just now", "4m ago", "2h ago" -- a list of exact timestamps is unreadable. */
export function relativeTime(then, now = Date.now()) {
  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/** Collapse whitespace so a multi-line statement fits one row of the list. */
export function oneLine(sql, max = 96) {
  const text = String(sql || '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

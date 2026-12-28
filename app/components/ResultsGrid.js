'use client';

/**
 * ResultsGrid — the results table.
 *
 * Cell rendering is the substance here, not decoration. Rows from this store
 * carry deep JSON, so every cell is classified before it is rendered and
 * objects or arrays become an openable `{…} ⤢` chip instead of
 * "[object Object]".
 *
 * On top of that it does the three things you always end up needing once a
 * query returns 400 rows: find one of them, order them by a column, and get
 * them out of the browser. The logic for all three lives in lib/result-export
 * so it can be tested; this file only renders it.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import JsonDrawer from './JsonDrawer';
import {
  cellToText,
  deriveColumns,
  exportFilename,
  filterRows,
  nextSortDirection,
  sortRows,
  toCsv,
  SORT_ASC,
  SORT_DESC,
} from '@/lib/result-export';

const MAX_INLINE_STRING = 120;

/**
 * Above this, the entry animation is dropped.
 *
 * Staggering 500 rows means 500 elements each with their own delay, which
 * costs more than the effect is worth and arrives as a visible ripple rather
 * than a reveal. Small result sets get the animation; large ones just appear.
 */
const ANIMATE_ROWS_UPTO = 60;

function classify(value) {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return 'array';
  if (value instanceof Date) return 'date';
  if (typeof value === 'object') return 'object';
  return typeof value;
}

function Cell({ value, onOpen, label }) {
  const kind = classify(value);

  if (kind === 'null') return <span className="cell-null">null</span>;

  if (kind === 'object' || kind === 'array') {
    const size = kind === 'array' ? value.length : Object.keys(value).length;
    return (
      <button type="button" className="cell-json" onClick={() => onOpen(value, label)}>
        {kind === 'array' ? `[${size}]` : '{…}'} ⤢
      </button>
    );
  }

  if (kind === 'boolean') {
    return <span className="cell-bool">{value ? 'true' : 'false'}</span>;
  }

  if (kind === 'number') return <span className="cell-num">{String(value)}</span>;

  if (kind === 'date') return <span>{value.toISOString()}</span>;

  const text = String(value);
  if (text.length > MAX_INLINE_STRING) {
    return (
      <span title={text}>
        {text.slice(0, MAX_INLINE_STRING)}
        <button
          type="button"
          className="cell-json"
          style={{ marginLeft: 6 }}
          onClick={() => onOpen(value, label)}
        >
          ⤢
        </button>
      </span>
    );
  }
  return <span>{text}</span>;
}

export default function ResultsGrid({
  rows,
  elapsedMs,
  truncated,
  limitApplied,
  effectiveLimit,
  onSelectRow,
  selectable = false,
  emptyMessage = 'no rows',
  exportName = 'results',
}) {
  const [tab, setTab] = useState('results');
  const [drawer, setDrawer] = useState({ open: false, value: null, title: '' });
  const [needle, setNeedle] = useState('');
  const [sort, setSort] = useState({ column: null, direction: null });
  const [flash, setFlash] = useState(null);
  const flashTimer = useRef(null);

  const columns = useMemo(() => deriveColumns(rows || []), [rows]);

  /*
   * Filter first, then sort. The other order would sort rows that are about
   * to be thrown away, which on a 500-row result is the whole cost of the
   * sort wasted on every keystroke.
   */
  const view = useMemo(
    () => sortRows(filterRows(rows || [], needle), sort.column, sort.direction),
    [rows, needle, sort]
  );

  const openDrawer = (value, title) => setDrawer({ open: true, value, title });
  const closeDrawer = () => setDrawer({ open: false, value: null, title: '' });

  const total = rows ? rows.length : 0;
  const shown = view.length;
  const filtering = needle.trim().length > 0;

  const say = useCallback((message) => {
    setFlash(message);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 2200);
  }, []);

  function toggleSort(column) {
    setSort((current) =>
      current.column === column
        ? { column, direction: nextSortDirection(current.direction) }
        : { column, direction: SORT_ASC }
    );
  }

  /**
   * Exports carry whatever is on screen, filter and sort included -- if you
   * narrowed 500 rows to the 3 you care about, those 3 are what you wanted.
   */
  function download(text, mime, extension) {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportFilename(exportName, extension);
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoke on the next frame, not immediately: Safari has not started
    // reading the blob by the time click() returns.
    requestAnimationFrame(() => URL.revokeObjectURL(url));
    say(`${shown} row${shown === 1 ? '' : 's'} exported`);
  }

  async function copyJson() {
    const text = JSON.stringify(view, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      say('copied as JSON');
    } catch {
      // Clipboard access needs a secure context; over a plain-HTTP tunnel it
      // simply is not there. Say so rather than failing silently.
      say('clipboard unavailable — use Raw JSON');
    }
  }

  const sortHint = (column) => {
    if (sort.column !== column) return '';
    return sort.direction === SORT_ASC ? ' ▲' : sort.direction === SORT_DESC ? ' ▼' : '';
  };

  return (
    <div className="panel results-panel">
      <div className="panel-head">
        <div className="tabs">
          <button
            type="button"
            className={`tab${tab === 'results' ? ' active' : ''}`}
            onClick={() => setTab('results')}
          >
            Results
          </button>
          <button
            type="button"
            className={`tab${tab === 'json' ? ' active' : ''}`}
            onClick={() => setTab('json')}
          >
            Raw JSON
          </button>
        </div>

        <span className="topbar-spacer" />

        {total > 0 ? (
          <input
            type="search"
            className="grid-find"
            placeholder="find in results…"
            value={needle}
            onChange={(e) => setNeedle(e.target.value)}
            aria-label="Find in results"
          />
        ) : null}

        <span className="mono-sm muted" aria-live="polite">
          {filtering ? `${shown} of ${total}` : `${total} row${total === 1 ? '' : 's'}`}
          {typeof elapsedMs === 'number' ? ` · ${elapsedMs} ms` : ''}
        </span>

        {limitApplied ? (
          <span className="tag tag-accent" title="No LIMIT in your query, so one was applied">
            LIMIT {effectiveLimit}
          </span>
        ) : null}
        {truncated ? (
          <span className="tag tag-warn" title="The row cap was reached; more rows exist">
            truncated
          </span>
        ) : null}

        {total > 0 ? (
          <>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => download(toCsv(view, columns), 'text/csv', 'csv')}
              title="Download what is shown, as CSV"
            >
              ⤓ CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={copyJson}
              title="Copy what is shown to the clipboard, as JSON"
            >
              ⧉ JSON
            </button>
          </>
        ) : null}
      </div>

      {flash ? (
        <div className="grid-flash mono-sm" role="status">
          {flash}
        </div>
      ) : null}

      {tab === 'results' ? (
        shown === 0 ? (
          <div className="empty">
            {filtering ? `nothing in these ${total} rows matches “${needle.trim()}”` : emptyMessage}
          </div>
        ) : (
          <div className="grid-scroll">
            <table className={`grid${shown <= ANIMATE_ROWS_UPTO ? ' grid-reveal' : ''}`}>
              <thead>
                <tr>
                  {selectable ? <th style={{ width: 34 }} /> : null}
                  <th style={{ width: 44 }}>#</th>
                  {columns.map((column) => (
                    <th key={column} className="th-sortable">
                      <button
                        type="button"
                        className="th-sort"
                        onClick={() => toggleSort(column)}
                        title="Sort by this column"
                        aria-label={`Sort by ${column}`}
                        /* aria-sort is what a screen reader announces; the
                           arrow glyph is invisible to it. */
                        aria-sort={
                          sort.column !== column || !sort.direction
                            ? 'none'
                            : sort.direction === SORT_ASC
                              ? 'ascending'
                              : 'descending'
                        }
                      >
                        {column}
                        <span className="th-arrow">{sortHint(column)}</span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    style={
                      shown <= ANIMATE_ROWS_UPTO
                        ? { '--pk-row': rowIndex }
                        : undefined
                    }
                  >
                    {selectable ? (
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Open this row for edit or delete"
                          onClick={() => onSelectRow(row)}
                        >
                          ✎
                        </button>
                      </td>
                    ) : null}
                    <td className="faint">{rowIndex + 1}</td>
                    {columns.map((column) => (
                      <td
                        key={column}
                        /* Double-click copies the cell. The alternative is
                           selecting text out of a JSON chip, which is not
                           selectable, so account numbers were being retyped. */
                        onDoubleClick={() => {
                          const text = cellToText(row ? row[column] : null);
                          navigator.clipboard
                            ?.writeText(text)
                            .then(() => say(`copied ${column}`))
                            .catch(() => say('clipboard unavailable'));
                        }}
                      >
                        <Cell
                          value={row ? row[column] : null}
                          label={`row ${rowIndex + 1} · ${column}`}
                          onOpen={openDrawer}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <pre className="logbox" style={{ maxHeight: 420 }}>
          {JSON.stringify(view, null, 2)}
        </pre>
      )}

      <JsonDrawer
        open={drawer.open}
        title={drawer.title}
        value={drawer.value}
        onClose={closeDrawer}
      />
    </div>
  );
}

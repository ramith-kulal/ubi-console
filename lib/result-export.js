/**
 * result-export.js — turning a result set into something you can take away,
 * sort, or search.
 *
 * Pure functions over plain rows, deliberately: the Results grid is the one
 * place in this app where a mistake is silent. A sort that drops rows, or a
 * CSV that loses a comma, looks exactly like correct output. So the logic
 * lives here where it can be tested, and the component only renders.
 *
 * Rows from this store are not flat. A cell can hold a nested object, an
 * array, a null, or a 4 KB string, and every function here has to survive all
 * of them without throwing and without inventing data.
 */

/** One stable text form per cell, shared by search, sort and CSV. */
export function cellToText(value) {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      // Circular, or something that refuses to serialise. Say so rather than
      // writing "[object Object]" into an export someone will rely on.
      return '[unserialisable]';
    }
  }
  return String(value);
}

/**
 * The union of keys across every row, in first-seen order.
 *
 * Union rather than the first row's keys: this store returns documents, and
 * two rows of the same table genuinely can carry different fields. Taking
 * row 0 as the schema would silently hide every column that happens to be
 * absent from it.
 */
export function deriveColumns(rows) {
  const ordered = [];
  const seen = new Set();
  for (const row of rows || []) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        ordered.push(key);
      }
    }
  }
  return ordered;
}

/* ------------------------------------------------------------------ search */

/**
 * Substring match across every column, case-insensitive.
 *
 * Searches the rendered text, not the raw value, so what you type matches
 * what you can see on screen -- including inside a collapsed JSON cell, which
 * is usually exactly where the id you are hunting for is hiding.
 */
export function filterRows(rows, needle) {
  const query = String(needle || '').trim().toLowerCase();
  if (!query) return rows || [];
  return (rows || []).filter((row) => {
    if (!row || typeof row !== 'object') return cellToText(row).toLowerCase().includes(query);
    return Object.values(row).some((value) => cellToText(value).toLowerCase().includes(query));
  });
}

/* -------------------------------------------------------------------- sort */

/**
 * Compare two cells for sorting.
 *
 * Numbers compare as numbers, which is the whole reason this is not just
 * String() -- "10" sorting before "9" in a column of amounts is the kind of
 * wrong that gets read as a real number. Empty cells always sink to the
 * bottom regardless of direction, because "no value" is not a small value and
 * a page of nulls at the top is never what was wanted.
 */
const isEmpty = (v) => v === null || v === undefined || v === '';

function compareCells(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return (a ? 1 : 0) - (b ? 1 : 0);

  const aText = cellToText(a);
  const bText = cellToText(b);

  // Numeric strings are extremely common here -- ids, amounts, account
  // numbers all arrive as text. Compare those as numbers too.
  const aNum = Number(aText);
  const bNum = Number(bText);
  if (aText !== '' && bText !== '' && Number.isFinite(aNum) && Number.isFinite(bNum)) {
    return aNum - bNum;
  }

  return aText.localeCompare(bText, undefined, { numeric: true, sensitivity: 'base' });
}

export const SORT_NONE = null;
export const SORT_ASC = 'asc';
export const SORT_DESC = 'desc';

/**
 * Sort a copy of the rows. Returns the input untouched when there is no sort,
 * so "unsorted" really means the order the database sent -- which for a query
 * with its own ORDER BY is the answer, and must stay reachable.
 */
export function sortRows(rows, column, direction) {
  const list = rows || [];
  if (!column || !direction) return list;
  const sign = direction === SORT_DESC ? -1 : 1;
  // Decorate with the original index so equal cells keep their arrival order;
  // Array.prototype.sort is specified as stable, but the index also makes the
  // intent explicit to the next person reading this.
  return list
    .map((row, index) => ({ row, index }))
    .sort((x, y) => {
      const a = x.row ? x.row[column] : null;
      const b = y.row ? y.row[column] : null;

      // Empties sink in BOTH directions, so this is settled before `sign` is
      // applied. "No value" is not a small value, and a descending sort that
      // opens with a page of nulls has buried the answer.
      if (isEmpty(a) || isEmpty(b)) {
        if (isEmpty(a) && isEmpty(b)) return x.index - y.index;
        return isEmpty(a) ? 1 : -1;
      }

      const result = compareCells(a, b);
      return result !== 0 ? result * sign : x.index - y.index;
    })
    .map((entry) => entry.row);
}

/** The next state of a header clicked repeatedly: asc -> desc -> unsorted. */
export function nextSortDirection(current) {
  if (current === SORT_ASC) return SORT_DESC;
  if (current === SORT_DESC) return SORT_NONE;
  return SORT_ASC;
}

/* --------------------------------------------------------------------- CSV */

/**
 * Cells that a spreadsheet would execute instead of display.
 *
 * Excel, LibreOffice and Sheets all treat a leading =, +, - or @ as the start
 * of a formula, so a value like `=cmd|'/c calc'!A1` sitting in a database
 * column becomes code the moment someone opens the export. The data here is
 * operational records, not trusted input, and this export is explicitly meant
 * to be opened in a spreadsheet -- so the guard is not theoretical.
 */
const FORMULA_LEAD = /^[=+\-@\t\r]/;

function csvField(value) {
  let text = cellToText(value);
  if (FORMULA_LEAD.test(text)) text = `'${text}`;
  // Quote when the field contains anything that would otherwise end it, and
  // double any embedded quote. RFC 4180.
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

/**
 * Serialise rows to CSV.
 *
 * CRLF line endings and a UTF-8 BOM, both for the same reason: the file is
 * going to be opened in Excel on Windows, and without the BOM every non-ASCII
 * name in it arrives as mojibake.
 */
export function toCsv(rows, columns) {
  const cols = columns && columns.length ? columns : deriveColumns(rows);
  const lines = [cols.map(csvField).join(',')];
  for (const row of rows || []) {
    lines.push(cols.map((col) => csvField(row ? row[col] : null)).join(','));
  }
  return `\ufeff${lines.join('\r\n')}\r\n`;
}

/** A filename that sorts chronologically and survives every filesystem. */
export function exportFilename(prefix, extension, now = new Date()) {
  const stamp = now.toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
  const safe = String(prefix || 'results').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return `${safe || 'results'}_${stamp}.${extension}`;
}

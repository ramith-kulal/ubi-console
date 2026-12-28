/**
 * result-export.test.js — search, sort and CSV over real-shaped rows.
 *
 * These three are the quiet ones: a sort that loses a row, or a CSV that
 * swallows a comma, produces output that looks completely normal. Nobody
 * re-reads an export to check it against the screen, so the checking has to
 * happen here.
 */

import { describe, it, expect } from './harness.js';
import {
  cellToText,
  deriveColumns,
  filterRows,
  sortRows,
  nextSortDirection,
  toCsv,
  exportFilename,
  SORT_ASC,
  SORT_DESC,
  SORT_NONE,
} from '../lib/result-export.js';

describe('deriveColumns', () => {
  it('unions keys across rows instead of trusting the first one', () => {
    // The failure this guards: row 0 has no `pan`, so taking its keys as the
    // schema would hide that column from the grid and from every export.
    const rows = [{ id: 1 }, { id: 2, pan: 'ABCDE1234F' }, { id: 3, aadhaar: '…' }];
    expect(deriveColumns(rows)).toEqual(['id', 'pan', 'aadhaar']);
  });

  it('survives nulls, arrays and non-objects in the row list', () => {
    expect(deriveColumns([null, 'x', [1, 2], { a: 1 }])).toEqual(['a']);
    expect(deriveColumns(null)).toEqual([]);
  });
});

describe('cellToText', () => {
  it('renders each cell kind without inventing anything', () => {
    expect(cellToText(null)).toBe('');
    expect(cellToText(undefined)).toBe('');
    expect(cellToText(0)).toBe('0');
    expect(cellToText(false)).toBe('false');
    expect(cellToText({ a: 1 })).toBe('{"a":1}');
    expect(cellToText([1, 2])).toBe('[1,2]');
  });

  it('does not throw on a circular object', () => {
    const loop = { name: 'x' };
    loop.self = loop;
    expect(cellToText(loop)).toBe('[unserialisable]');
  });
});

describe('filterRows', () => {
  const rows = [
    { id: 1, name: 'ASHA', meta: { branch: 'MUMBAI' } },
    { id: 2, name: 'RAVI', meta: { branch: 'DELHI' } },
  ];

  it('matches case-insensitively across every column', () => {
    expect(filterRows(rows, 'ravi')).toHaveLength(1);
    expect(filterRows(rows, 'RAVI')).toHaveLength(1);
  });

  it('reaches inside a collapsed JSON cell', () => {
    // The grid shows `{…}` for this cell, but the id people search for is
    // usually in there, so the search has to see the serialised form.
    expect(filterRows(rows, 'mumbai')).toHaveLength(1);
  });

  it('returns everything for an empty or whitespace needle', () => {
    expect(filterRows(rows, '')).toHaveLength(2);
    expect(filterRows(rows, '   ')).toHaveLength(2);
  });
});

describe('sortRows', () => {
  it('sorts numbers numerically, not as text', () => {
    const rows = [{ n: 9 }, { n: 10 }, { n: 1 }];
    expect(sortRows(rows, 'n', SORT_ASC).map((r) => r.n)).toEqual([1, 9, 10]);
    expect(sortRows(rows, 'n', SORT_DESC).map((r) => r.n)).toEqual([10, 9, 1]);
  });

  it('sorts numeric strings numerically too', () => {
    // Ids and amounts arrive from this store as text; "10" must not precede "9".
    const rows = [{ n: '9' }, { n: '10' }, { n: '1' }];
    expect(sortRows(rows, 'n', SORT_ASC).map((r) => r.n)).toEqual(['1', '9', '10']);
  });

  it('sinks empty cells to the bottom in both directions', () => {
    const rows = [{ n: null }, { n: 5 }, { n: undefined }, { n: 2 }];
    expect(sortRows(rows, 'n', SORT_ASC).slice(0, 2).map((r) => r.n)).toEqual([2, 5]);
    expect(sortRows(rows, 'n', SORT_DESC).slice(0, 2).map((r) => r.n)).toEqual([5, 2]);
  });

  it('keeps every row — sorting must never be a filter', () => {
    const rows = [{ n: 2 }, { n: null }, {}, { n: 'x' }, { other: 1 }];
    expect(sortRows(rows, 'n', SORT_ASC)).toHaveLength(5);
  });

  it('returns the original order when there is no sort', () => {
    // A query with its own ORDER BY is already the answer; "unsorted" has to
    // stay reachable, which is why the third click clears the sort.
    const rows = [{ n: 3 }, { n: 1 }];
    expect(sortRows(rows, 'n', SORT_NONE)).toEqual(rows);
    expect(sortRows(rows, null, SORT_ASC)).toEqual(rows);
  });

  it('cycles asc -> desc -> none', () => {
    expect(nextSortDirection(SORT_NONE)).toBe(SORT_ASC);
    expect(nextSortDirection(SORT_ASC)).toBe(SORT_DESC);
    expect(nextSortDirection(SORT_DESC)).toBe(SORT_NONE);
  });
});

describe('toCsv', () => {
  it('quotes fields containing a comma, quote or newline', () => {
    const csv = toCsv([{ a: 'x,y', b: 'he said "hi"', c: 'line1\nline2' }]);
    expect(csv).toContain('"x,y"');
    expect(csv).toContain('"he said ""hi"""');
    expect(csv).toContain('"line1\nline2"');
  });

  it('neutralises cells a spreadsheet would execute', () => {
    // =, +, - and @ start a formula in Excel, LibreOffice and Sheets. These
    // values come out of a database, not a trusted author.
    const csv = toCsv([{ a: '=1+1' }, { a: '@SUM(A1)' }, { a: '-2+3' }, { a: '+1' }]);
    expect(csv).toContain("'=1+1");
    expect(csv).toContain("'@SUM(A1)");
    expect(csv).toContain("'-2+3");
    expect(csv).toContain("'+1");
  });

  it('writes a header, one line per row, and a BOM for Excel', () => {
    const csv = toCsv([{ a: 1, b: 2 }, { a: 3, b: 4 }]);
    expect(csv.startsWith('\ufeff')).toBeTruthy();
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('a,b'); // trim() has already eaten the BOM
  });

  it('leaves a missing column empty rather than writing undefined', () => {
    const csv = toCsv([{ a: 1 }, { b: 2 }]);
    expect(csv).toContain('1,');
    expect(csv.includes('undefined')).toBeFalsy();
  });

  it('serialises a nested cell as JSON', () => {
    expect(toCsv([{ a: { b: 1 } }])).toContain('"{""b"":1}"');
  });
});

describe('exportFilename', () => {
  it('stamps the time and strips anything a filesystem would object to', () => {
    const name = exportFilename('CUSTID DETAILS/x', 'csv', new Date('2026-12-28T10:11:12Z'));
    expect(name).toBe('CUSTID-DETAILS-x_2026-12-28_10-11-12.csv');
  });

  it('falls back to a usable name when the prefix is all punctuation', () => {
    expect(exportFilename('///', 'json', new Date('2026-12-28T10:11:12Z'))).toBe(
      'results_2026-12-28_10-11-12.json'
    );
  });
});

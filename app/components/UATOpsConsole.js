'use client';

/**
 * UATOpsConsole — Operations Console that calls the KCC UAT backend REST API
 * at https://kccnewuat.unionbankofindia.bank.in/v1/operations/*
 * (through the /api/uat-ops proxy).
 *
 * Flow:
 *   1. Config is loaded (from backend or hardcoded fallback)
 *   2. Search: POST /api/uat-ops/search → rows
 *   3. View JSON: POST /api/uat-ops/view-json → full row
 *   4. Action: POST /api/uat-ops/plan → preview + confirmToken
 *   5. Confirm: POST /api/uat-ops/execute → mutation
 *
 * Unlike the local OpsConsole which builds SQL server-side and routes through
 * query-guard, this screen talks to the UAT backend's REST API directly.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import JsonDrawer from './JsonDrawer';
import PokeBall from './PokeBall';
import secureFetch from './secureFetch';
import Pokemon, { PokemonFx, speciesFor } from './Pokemon';
import usePokeMode from './usePokeMode';
import {
  gotchaText,
  pickFrom,
  NOTHING_FOUND,
  EMPTY_TABLE,
  SEARCHING,
  SUPER_EFFECTIVE,
} from '../poke-copy';

/* ------------------------------------------------------------------ constants */

// Display/reference only — every request goes through the /api/uat-ops proxy,
// which owns the real upstream base URL.
const UAT_HOST = 'https://kccnewuat.unionbankofindia.bank.in';

const STATE_GROUPS = [
  'KARNATAKA', 'MP', 'TELANGANA', 'ANDHRA', 'UP',
  'MAHARASHTRA', 'OD', 'TN', 'RJ', 'GJ', 'CH', 'TR', 'AS',
];

const TABLE_KEYS = ['APPLICANTS_NEW_LOAN_CASES', 'CUSTID_DETAILS', 'CLOGIN'];

const TABLE_LABELS = {
  APPLICANTS_NEW_LOAN_CASES: 'New loan cases',
  CUSTID_DETAILS: 'CustID details',
  CLOGIN: 'Banker logins',
};

/**
 * Aadhaar is a path into the `aadhar_details` JSON column, not a column of its
 * own — the same path ubi-backend matches on
 * (`WHERE a.aadhar_details.aadharNo="…"`). Only the applicant table has one.
 */
const AADHAAR_FIELD = 'aadhar_details.aadharNo';

const SEARCH_FIELDS = {
  APPLICANTS_NEW_LOAN_CASES: [
    'custId', 'id', 'acc_no', 'mobile_no', AADHAAR_FIELD, 'applicant_name',
    'loanAccountNo', 'ubi_reference_no', 'appStatus', 'branch_code', 'state',
  ],
  CUSTID_DETAILS: ['custId', 'acc_no', 'mobile_no', 'loan_acc_no', 'id', 'state'],
  CLOGIN: ['userName', 'mobileNo', 'email', 'staffId', 'branchOrRlhId', 'id'],
};

const SUMMARY_FIELDS = {
  APPLICANTS_NEW_LOAN_CASES: ['custId', 'applicant_name', 'mobile_no'],
  CUSTID_DETAILS: ['custId', 'acc_no', 'mobile_no', 'state'],
  CLOGIN: ['userName', 'mobileNo', 'email', 'staffId'],
};

const FIELD_LABELS = {
  custId: 'Customer ID',
  applicant_name: 'Applicant',
  mobile_no: 'Mobile',
  acc_no: 'Account no.',
  state: 'State',
  userName: 'Username',
  mobileNo: 'Mobile',
  email: 'Email',
  staffId: 'Staff ID',
  appStatus: 'Application status',
  loan_acc_no: 'Loan Account',
};

/**
 * Reading hints for the "Find by" picker. The picker shows raw column names
 * because those are what the backend matches on; this says what may be typed
 * where the name does not.
 */
const SEARCH_FIELD_HINTS = {
  [AADHAAR_FIELD]:
    '12-digit Aadhaar number, or the vault reference key a vaulted row stores instead',
};

/**
 * Aadhaar gets pasted in its printed grouping ("1234 5678 9012"); the
 * separators are formatting, not data. A wrong-length run of digits is a typo
 * rather than a search term, and saying so beats an empty grid that reads as
 * "no such applicant".
 */
function normaliseSearchValue(searchField, raw) {
  if (searchField !== AADHAAR_FIELD) return raw;
  const compact = raw.replace(/[\s-]/g, '');
  // Only a run of digits is a number being grouped. A vault reference key may
  // contain a hyphen of its own, so it is searched for exactly as typed.
  if (!/^\d+$/.test(compact)) return raw;
  if (compact.length !== 12) {
    throw new Error(
      `An Aadhaar number is 12 digits — "${raw}" has ${compact.length}. ` +
        'If you meant a vault reference key, paste the key itself.'
    );
  }
  return compact;
}

const WIDTHS = {
  custId: '170px',
  applicant_name: 'minmax(140px, 1fr)',
  mobile_no: '110px',
  mobileNo: '110px',
  acc_no: '160px',
  state: '80px',
  userName: 'minmax(120px, 1fr)',
  email: 'minmax(160px, 1fr)',
  staffId: '100px',
  loan_acc_no: '160px',
};

const VALID_STATUSES = [
  { value: 'satsureReportGenerated', label: 'Satsure Report Generated' },
  { value: 'satsureReportFailed', label: 'Satsure Report Failed' },
  { value: 'LAND_RECORD', label: 'Land Record' },
  { value: 'docsExecuted', label: 'Docs Executed' },
  { value: 'docsExecutedRequest', label: 'Docs Executed Request' },
  { value: 'loanDisbursed', label: 'Loan Disbursed' },
  { value: 'cropPatternSubmitted', label: 'Crop Pattern Submitted' },
  { value: 'cropPatternFailed', label: 'Crop Pattern Failed' },
  { value: 'loanRefNoGenerated', label: 'Loan RefNo Generated' },
  { value: 'loanAmountCalculated', label: 'Loan Amount Calculated' },
  { value: 'loanAmountCalculationFailed', label: 'Loan Amount Calculation Failed' },
];

const NULLABLE_PATHS = [
  { path: 'docs', clear: 'null', label: 'docs (entire object)' },
  { path: 'docs.assets', clear: 'null', label: 'docs.assets' },
  { path: 'docs.assets.bhoomi', clear: 'null', label: 'docs.assets.bhoomi' },
  { path: 'docs.assets.bhoomi.files', clear: '[]', label: 'docs.assets.bhoomi.files' },
  { path: 'docs.assets.bhoomi_land', clear: 'null', label: 'docs.assets.bhoomi_land' },
  { path: 'docs.assets.bhoomi_land.files', clear: '[]', label: 'docs.assets.bhoomi_land.files' },
  { path: 'docs.assets.satSure', clear: 'null', label: 'docs.assets.satSure' },
  { path: 'docs.assets.satSure.input', clear: '[]', label: 'docs.assets.satSure.input' },
  { path: 'docs.id', clear: 'null', label: 'docs.id (identity documents)' },
  { path: 'trackerObj', clear: 'null', label: 'trackerObj' },
  { path: 'profile', clear: 'null', label: 'profile' },
  { path: 'crifReport', clear: '[]', label: 'crifReport' },
  { path: 'creditReport', clear: '[]', label: 'creditReport' },
  { path: 'statusLog', clear: '[]', label: 'statusLog' },
  { path: 'loanProposedData', clear: 'null', label: 'loanProposedData' },
  { path: 'croppingPatternProposed', clear: 'null', label: 'croppingPatternProposed' },
  { path: 'addDocs', clear: '[]', label: 'addDocs' },
];

/* --------------------------------------------------------- action definitions */

const ACTIONS = {
  APPLICANTS_NEW_LOAN_CASES: [
    { action: 'set-app-status', label: 'Set application status', destructive: false },
    { action: 'clear-path', label: 'Clear / null a field', destructive: true, needsPath: true },
    { action: 'reset-land-record', label: 'Reset land record', destructive: true },
    { action: 'delete-applicant', label: 'Delete new-loan-case row', destructive: true, isDelete: true },
  ],
  CUSTID_DETAILS: [
    { action: 'delete-custid', label: 'Delete CUSTID_DETAILS row', destructive: true, isDelete: true },
  ],
  CLOGIN: [],
};

/**
 * Action name -> the words the screen already uses for it.
 *
 * Derived from ACTIONS rather than typed out again, so a renamed button renames
 * itself in the activity log too.
 */
const ACTION_LABELS = Object.fromEntries(
  Object.values(ACTIONS)
    .flat()
    .map((a) => [a.action, a.label])
);

/** "2 minutes ago" — relative beats a timestamp for "who just did what". */
function sinceLabel(iso) {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return '';
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/** One line: who, what, where. */
function describeEntry(entry) {
  const what = ACTION_LABELS[entry.action] || entry.action || entry.op;
  const where = [entry.state, entry.table ? TABLE_LABELS[entry.table] || entry.table : null]
    .filter(Boolean)
    .join(' · ');
  return { what, where };
}

/* ------------------------------------------------------------------ component */

export default function UATOpsConsole() {
  const [configLoaded, setConfigLoaded] = useState(false);
  const [configError, setConfigError] = useState(null);

  const [stateGroup, setStateGroup] = useState('KARNATAKA');
  const [tableKey, setTableKey] = useState('APPLICANTS_NEW_LOAN_CASES');
  const [field, setField] = useState('custId');
  const [value, setValue] = useState('');
  const [limit, setLimit] = useState(50);
  const [physicalTable, setPhysicalTable] = useState(null);

  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState(null);
  const [rowCount, setRowCount] = useState(0);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [elapsedMs, setElapsedMs] = useState(null);

  /** Who did what on UAT, newest first. */
  const [audit, setAudit] = useState([]);
  const [auditOpen, setAuditOpen] = useState(false);

  /** Short flourish when a search that was looking for something finds it. */
  const [gotcha, setGotcha] = useState(null);

  /** A good haul gets a parade; it outlives the badge, so it has own state. */
  const [parade, setParade] = useState(null);

  /**
   * Poke mode in JS, only for strings that are REPLACED rather than added to.
   * Additive flourishes are gated in CSS so they never reach the
   * accessibility tree twice. No operational text goes through this.
   */
  const poke = usePokeMode();

  const [dialog, setDialog] = useState(null);
  const [typed, setTyped] = useState('');
  const [viewRow, setViewRow] = useState(null);

  /* ---------------------------------------------------------------- config */
  useEffect(() => {
    (async () => {
      try {
        const res = await secureFetch('/api/uat-ops/config', { cache: 'no-store' });
        if (res.ok) {
          // config loaded successfully — we can use server-provided values in the future
          await res.json();
        }
      } catch {
        // Backend config endpoint might not exist yet — fallback to hardcoded values is fine
      }
      setConfigLoaded(true);
    })();
  }, []);

  const searchFields = useMemo(
    () => SEARCH_FIELDS[tableKey] || [],
    [tableKey]
  );

  useEffect(() => {
    if (searchFields.length && !searchFields.includes(field)) setField(searchFields[0]);
  }, [searchFields, field]);

  const actions = useMemo(
    () => ACTIONS[tableKey] || [],
    [tableKey]
  );

  const statusAction = actions.find((a) => a.action === 'set-app-status') || null;
  const pathAction = actions.find((a) => a.needsPath) || null;
  const deleteAction = actions.find((a) => a.isDelete) || null;
  const menuActions = actions.filter(
    (a) => a !== statusAction && a !== deleteAction && !a.needsPath
  );
  const hasMenu = Boolean(pathAction || menuActions.length);

  /* ---------------------------------------------------------------- columns */
  const columns = useMemo(() => {
    const cols = (SUMMARY_FIELDS[tableKey] || []).map((key) => ({
      key,
      kind: 'field',
      width: WIDTHS[key] || 'minmax(120px, 1fr)',
    }));
    if (statusAction) cols.push({ key: 'appStatus', kind: 'status', width: '250px' });
    const width = 58 + (hasMenu ? 104 : 0) + (deleteAction ? 74 : 0);
    cols.push({ key: '__actions', kind: 'actions', width: `${width}px` });
    return cols;
  }, [tableKey, statusAction, deleteAction, hasMenu]);

  const template = columns.map((c) => c.width).join(' ');

  /** Snorlax for a table with nothing in it; otherwise whatever it hashes to. */
  const wildSpecies = value ? speciesFor(physicalTable || tableKey) : 'snorlax';

  /* ---------------------------------------------------------------- search / data load */
  const load = useCallback(
    async (filterValue, requestedLimit) => {
      setBusy(true);
      setError(null);
      setNotice(null);
      const t0 = Date.now();
      const queryVal = filterValue !== undefined ? filterValue : value;
      const hasFilter = Boolean(queryVal && String(queryVal).trim());
      const effectiveLimit = requestedLimit !== undefined ? requestedLimit : limit;
      const queryLimit = effectiveLimit === 'all' ? 'all' : Number(effectiveLimit);

      try {
        let res;
        if (hasFilter) {
          // Filtered search
          res = await secureFetch('/api/uat-ops/search', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              state: stateGroup,
              table: tableKey,
              searchField: field,
              searchValue: normaliseSearchValue(field, String(queryVal).trim()),
              limit: queryLimit,
              offset: 0,
            }),
          });
        } else {
          // Unfiltered / initial data fetch via /data endpoint
          res = await secureFetch('/api/uat-ops/data', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              state: stateGroup,
              table: tableKey,
              limit: queryLimit,
              offset: 0,
            }),
          });

          // Fallback to /search without filter if /data is not mounted
          if (res.status === 404 || res.status === 405) {
            res = await secureFetch('/api/uat-ops/search', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                state: stateGroup,
                table: tableKey,
                limit: queryLimit,
                offset: 0,
              }),
            });
          }
        }

        const data = await res.json();
        if (!res.ok) {
          setError(data.error || `Request failed (HTTP ${res.status})`);
          setRows(null);
          setRowCount(0);
          return;
        }

        const resultRows = data.rows || data.data || [];
        const count = data.count ?? data.totalCount ?? data.rowCount ?? resultRows.length;
        setRows(resultRows);
        setRowCount(count);
        // Only for a filtered search: the screen opens on a full listing.
        if (hasFilter && count > 0) {
          const seed = `${data.physicalTable || tableKey}:${field}:${queryVal}`;
          setGotcha({
            id: Date.now(),
            text: poke
              ? gotchaText(count, seed)
              : `Gotcha! ${count} row${count === 1 ? '' : 's'} caught`,
            // Carried on the object so the creature cannot change underneath
            // the animation that is already playing.
            species: speciesFor(seed),
          });

          if (count >= 10) {
            setParade({
              id: Date.now(),
              cast: [0, 1, 2, 3].map((n) => speciesFor(`${seed}#${n}`)),
            });
          }
        }
        setPhysicalTable(data.physicalTable || null);
        setElapsedMs(data.elapsedMs ?? (Date.now() - t0));
      } catch (err) {
        setError(err.message);
        setRows(null);
        setRowCount(0);
      } finally {
        setBusy(false);
      }
    },
    [stateGroup, tableKey, field, value, limit]
  );

  useEffect(() => {
    if (!gotcha) return undefined;
    const timer = setTimeout(() => setGotcha(null), 1900);
    return () => clearTimeout(timer);
  }, [gotcha]);

  // Long enough for the last of the four to clear the far edge.
  useEffect(() => {
    if (!parade) return undefined;
    const timer = setTimeout(() => setParade(null), 4600);
    return () => clearTimeout(timer);
  }, [parade]);

  const loadAudit = useCallback(async () => {
    try {
      const res = await fetch('/api/uat-audit');
      if (!res.ok) return;
      const data = await res.json();
      setAudit(data.entries || []);
    } catch {
      /* the activity log is informational; never break the screen over it */
    }
  }, []);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  // Auto-load when state, table, or config changes
  useEffect(() => {
    if (configLoaded) load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configLoaded, stateGroup, tableKey]);

  /* ----------------------------------------------------------- view full JSON */
  async function viewFullRow(row) {
    setBusy(true);
    try {
      const res = await secureFetch('/api/uat-ops/view-json', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          state: stateGroup,
          table: tableKey,
          id: row.id,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setViewRow(data.row || data.data || data);
      } else {
        // Fallback: just show what we have from the search results
        setViewRow(row);
      }
    } catch {
      // Fallback to the row data from the search
      setViewRow(row);
    } finally {
      setBusy(false);
    }
  }

  /* ---------------------------------------------------------------- actions */

  function statusOptions(current) {
    if (!current || VALID_STATUSES.some((s) => s.value === current)) return VALID_STATUSES;
    return [{ value: current, label: 'current value — not a known status' }, ...VALID_STATUSES];
  }

  /**
   * Open the plan → preview → confirm dialog.
   */
  function act(actionDef, row, param, label) {
    setTyped('');
    const next = { actionDef, row, param, label, plan: null, planError: null };
    setDialog(next);
    fetchPlan(next);
  }

  /** POST /plan to the UAT backend and populate the dialog. */
  async function fetchPlan(current) {
    setBusy(true);
    setError(null);
    try {
      const body = {
        state: stateGroup,
        table: tableKey,
        id: current.row.id,
        action: current.actionDef.action,
        reason: current.label,
      };

      // Add action-specific params
      if (current.actionDef.action === 'set-app-status') {
        body.params = { appStatus: current.param };
      } else if (current.actionDef.action === 'clear-path') {
        body.params = { fieldPath: current.param };
      }

      const res = await secureFetch('/api/uat-ops/plan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setDialog({ ...current, planError: data.error || 'Plan failed' });
        return;
      }

      setDialog({ ...current, plan: data.plan || data });
    } catch (err) {
      setDialog({ ...current, planError: err.message });
    } finally {
      setBusy(false);
    }
  }

  /** POST /execute to confirm and run the planned action. */
  async function confirm() {
    if (!dialog?.plan) return;
    const plan = dialog.plan;
    const isDestructive = dialog.actionDef.destructive && dialog.actionDef.isDelete;

    setDialog(null);
    setBusy(true);
    setError(null);
    try {
      const body = {
        confirmToken: plan.confirmToken,
      };
      if (isDestructive) {
        body.confirmText = dialog.row.id;
      }

      const res = await secureFetch('/api/uat-ops/execute', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          // Not in the body: the body goes upstream verbatim and the backend's
          // contract is not ours to extend. The proxy reads these for the
          // activity log and drops them.
          'x-ops-action': dialog.actionDef.action,
          'x-ops-state': stateGroup,
          'x-ops-table': tableKey,
          'x-ops-id': String(dialog.row.id ?? ''),
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Execute failed (HTTP ${res.status})`);
        return;
      }

      setNotice(data.message || plan.preview?.description || `${dialog.actionDef.label} completed`);
      await load();
      // The change was just written to the trail by the proxy; show it.
      await loadAudit();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  /** For destructive actions, typed confirmation must match the row id. */
  const typedOk = (() => {
    if (!dialog?.plan) return false;
    if (!dialog.actionDef.isDelete) return true;
    const required = dialog.plan.requiresConfirmationText || dialog.row.id;
    return typed === required;
  })();

  const isDelete = Boolean(dialog?.actionDef?.isDelete);

  /* ---------------------------------------------------------------- render */

  if (configError) {
    return (
      <div className="callout callout-danger">
        <span className="callout-icon">⛔</span>
        <div>{configError}</div>
      </div>
    );
  }
  if (!configLoaded) {
    return (
      <div className="panel">
        <div className="empty">Connecting to UAT backend…</div>
      </div>
    );
  }

  return (
    <>
      {/* ---------------------------------------------------------- UAT badge */}
      <div
        className="callout callout-warn"
        style={{ marginBottom: 10, padding: '6px 12px', fontSize: 12 }}
      >
        <span className="callout-icon">🔗</span>
        <div>
          <strong>UAT Backend</strong>
          {' — '}all operations go through the remote UAT server
        </div>
      </div>

      {/* ----------------------------------------------------------- toolbar */}
      <div className="ops-bar">
        <label className="ops-label" htmlFor="uat-state">
          State
        </label>
        <select
          id="uat-state"
          value={stateGroup}
          onChange={(e) => setStateGroup(e.target.value)}
          title="Each state has its own tables"
        >
          {STATE_GROUPS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <label className="ops-label" htmlFor="uat-table">
          Records
        </label>
        <select
          id="uat-table"
          value={tableKey}
          onChange={(e) => setTableKey(e.target.value)}
          title="Which kind of record to work with"
        >
          {TABLE_KEYS.map((k) => (
            <option key={k} value={k}>
              {TABLE_LABELS[k] || k}
            </option>
          ))}
        </select>

        <span className="ops-bar-sep" />

        <label className="ops-label" htmlFor="uat-field">
          Find by
        </label>
        <select
          id="uat-field"
          value={field}
          onChange={(e) => setField(e.target.value)}
          title="Which field to match on"
        >
          {searchFields.map((f) => (
            <option key={f} value={f} title={SEARCH_FIELD_HINTS[f] || f}>
              {f}
            </option>
          ))}
        </select>

        <input
          id="uat-value"
          type="text"
          className="ops-bar-input"
          placeholder={
            SEARCH_FIELD_HINTS[field]
              ? `${SEARCH_FIELD_HINTS[field]} — or leave blank to list every row`
              : `Type a ${field}, or leave blank to list every row`
          }
          value={value}
          autoComplete="off"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') load();
          }}
        />

        <label className="ops-label" htmlFor="uat-limit">
          Limit
        </label>
        <select
          id="uat-limit"
          value={limit}
          onChange={(e) => {
            const nextLim = e.target.value === 'all' ? 'all' : Number(e.target.value);
            setLimit(nextLim);
            load(undefined, nextLim);
          }}
          title="Limit number of rows or fetch all"
        >
          <option value={25}>25</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
          <option value="all">All</option>
        </select>

        <button
          type="button"
          className="btn btn-primary btn-ball"
          onClick={() => load()}
          disabled={busy}
        >
          {busy ? (
            <>
              <PokeBall size={12} spin />{' '}
              {poke ? pickFrom(SEARCHING, `${tableKey}:${field}:${value}`) : 'Searching…'}
            </>
          ) : (
            'Search'
          )}
        </button>
      </div>

      {gotcha ? (
        <div className="poke-gotcha pk-catch" key={gotcha.id} role="status">
          {/* The throw and the wiggle come from .pk-catch, so no wiggle prop. */}
          <PokeBall size={17} />
          <span className="pk-burst" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span>{gotcha.text}</span>
          <span className="pk-mascot">
            <Pokemon name={gotcha.species} size={22} idle />
            <PokemonFx name={gotcha.species} />
          </span>
        </div>
      ) : null}

      {notice ? (
        <div className="callout callout-ok" style={{ marginTop: 10 }}>
          <span className="callout-icon">✓</span>
          <div>
            {notice}
            {/* Additive decoration only: the summary above is the record of what
                actually ran and is never rewritten. */}
            <span className="pk-chip">
              <PokeBall size={10} />
              {pickFrom(SUPER_EFFECTIVE, notice)}
            </span>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="callout callout-danger" style={{ marginTop: 10 }}>
          <span className="callout-icon">⛔</span>
          <div>{error}</div>
        </div>
      ) : null}

      {/* -------------------------------------------------------------- rows */}
      <div className="panel" style={{ marginTop: 10 }}>
        <div className="panel-head">
          <span>
            {rows
              ? `${rowCount} row${rowCount === 1 ? '' : 's'}${
                  limit !== 'all' && rowCount >= Number(limit) ? ` (first ${limit})` : ''
                }`
              : '—'}
          </span>
          <span className="faint mono-sm" style={{ fontWeight: 400 }}>
            {physicalTable ? `in ${physicalTable}` : `${stateGroup} · ${TABLE_LABELS[tableKey] || tableKey}`}
          </span>
          <span className="topbar-spacer" />
          {elapsedMs != null ? (
            <span className="mono-sm faint">{elapsedMs} ms</span>
          ) : null}

          {/* A second reading of a state the spinning ball already gives. */}
          {busy ? (
            <span className="pk-runner" aria-hidden="true">
              <span>
                <span className="pk-walker-bob">
                  <Pokemon name="pikachu" size={19} />
                </span>
              </span>
            </span>
          ) : null}

          {parade && !busy ? (
            <span className="pk-parade" key={parade.id} aria-hidden="true">
              {parade.cast.map((who, n) => (
                <span key={`${parade.id}-${n}`}>
                  <span className="pk-walker-bob">
                    <Pokemon name={who} size={18} />
                  </span>
                </span>
              ))}
            </span>
          ) : null}
        </div>

        {!rows || rowCount === 0 ? (
          <div className={`empty${busy ? '' : ' empty-wild'}`}>
            {busy ? (
              'Searching…'
            ) : (
              <>
                <div className="pk-scene" aria-hidden="true">
                  <Pokemon name={wildSpecies} size={46} idle />
                  {wildSpecies === 'snorlax' ? (
                    <span className="pk-zzz">
                      <span>z</span>
                      <span>z</span>
                      <span>z</span>
                    </span>
                  ) : null}
                  <div className="pk-scene-grass" />
                </div>
                {value ? (
              <>
                No row where <span className="mono">{field}</span> is &ldquo;{value}&rdquo;.
                <div className="faint" style={{ marginTop: 5 }}>
                  Records are per state — check the State picker above if you expected one.
                </div>
                {field === AADHAAR_FIELD ? (
                  <div className="faint" style={{ marginTop: 5 }}>
                    A row whose Aadhaar has been vaulted stores the vault reference key in
                    this column, not the number — search for the key to find it.
                  </div>
                ) : null}
                <div className="pk-flavour">
                  {pickFrom(NOTHING_FOUND, `${tableKey}:${field}:${value}`)}
                </div>
              </>
                ) : (
                  <>
                    {`No rows found.`}
                    <div className="pk-flavour">
                      {pickFrom(EMPTY_TABLE, physicalTable || tableKey)}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="ops-table">
            <div className="ops-row ops-row-head" style={{ gridTemplateColumns: template }}>
              {columns.map((col) => (
                <span key={col.key} title={col.kind === 'actions' ? undefined : col.key}>
                  {col.kind === 'actions' ? '' : FIELD_LABELS[col.key] || col.key}
                </span>
              ))}
            </div>

            {rows.map((row, i) => (
              <div
                className="ops-row"
                key={row.id || i}
                style={{ gridTemplateColumns: template }}
              >
                {columns.map((col) => {
                  /* ------------------------------------------- a plain field */
                  if (col.kind === 'field') {
                    const cell = row[col.key];
                    return (
                      <span className="ops-cell" key={col.key} title={String(cell ?? '')}>
                        {cell === undefined || cell === null ? (
                          <span className="cell-null">—</span>
                        ) : (
                          String(cell)
                        )}
                      </span>
                    );
                  }

                  /* -------------------- status as the control it should be */
                  if (col.kind === 'status') {
                    return (
                      <select
                        key={col.key}
                        className="ops-status-select"
                        aria-label={`appStatus for ${row.custId || row.id}`}
                        value={row.appStatus ?? ''}
                        disabled={busy || !row.id}
                        onChange={(e) =>
                          act(
                            statusAction,
                            row,
                            e.target.value,
                            `appStatus → ${e.target.value}`
                          )
                        }
                      >
                        {row.appStatus == null ? (
                          <option value="">— not set —</option>
                        ) : null}
                        {statusOptions(row.appStatus).map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.value}
                          </option>
                        ))}
                      </select>
                    );
                  }

                  /* ------------------------------------------------- controls */
                  return (
                    <span className="ops-cell-actions" key={col.key}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="See the whole row as JSON"
                        onClick={() => viewFullRow(row)}
                      >
                        View
                      </button>

                      {hasMenu ? (
                        <select
                          className="ops-action-select"
                          aria-label={`Fixes for ${row.custId || row.id}`}
                          title="Clear a field, or run a fix on this row"
                          value=""
                          disabled={busy || !row.id}
                          onChange={(e) => {
                            const [name, param] = e.target.value.split('::');
                            e.target.value = '';
                            if (name === pathAction?.action) {
                              act(pathAction, row, param, `Clear ${param}`);
                              return;
                            }
                            const chosen = menuActions.find((a) => a.action === name);
                            if (chosen) act(chosen, row, undefined, chosen.label);
                          }}
                        >
                          <option value="">Fix…</option>

                          {pathAction ? (
                            <optgroup label="Clear a field on this row">
                              {NULLABLE_PATHS.map((p) => (
                                <option
                                  key={p.path}
                                  value={`${pathAction.action}::${p.path}`}
                                >
                                  {p.label || p.path} → {p.clear}
                                </option>
                              ))}
                            </optgroup>
                          ) : null}

                          {menuActions.length ? (
                            <optgroup label="Start part of the journey again">
                              {menuActions.map((a) => (
                                <option key={a.action} value={a.action}>
                                  {a.label}
                                </option>
                              ))}
                            </optgroup>
                          ) : null}
                        </select>
                      ) : null}

                      {deleteAction ? (
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          disabled={busy || !row.id}
                          title={`${deleteAction.label} — cannot be undone`}
                          onClick={() =>
                            act(deleteAction, row, undefined, deleteAction.label)
                          }
                        >
                          Delete
                        </button>
                      ) : null}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------ dialog */}
      {dialog ? (
        <div className="modal-backdrop" onClick={() => setDialog(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <span>{dialog.actionDef.destructive ? '⚠' : '✎'}</span>
              <span>{dialog.label || dialog.actionDef.label}</span>
              <span className="topbar-spacer" />
              <span className="faint mono-sm">{dialog.row.custId || dialog.row.id}</span>
            </div>

            <div className="modal-body stack-sm">
              {dialog.planError ? (
                <div className="callout callout-danger">
                  <span className="callout-icon">⛔</span>
                  <div>{dialog.planError}</div>
                </div>
              ) : !dialog.plan ? (
                <div className="faint mono-sm">
                  Asking UAT backend what this would change…
                </div>
              ) : (
                <>
                  <div
                    className={`callout ${
                      dialog.actionDef.destructive ? 'callout-danger' : 'callout-warn'
                    }`}
                  >
                    <span className="callout-icon">{isDelete ? '⛔' : '⚠'}</span>
                    <div>
                      <strong>
                        {dialog.plan.preview?.description || dialog.plan.summary || dialog.label}
                      </strong>
                      <div style={{ marginTop: 4 }}>
                        {isDelete
                          ? 'The row will be gone. This cannot be undone.'
                          : 'Nothing has run yet — this happens when you confirm.'}
                      </div>
                      <div className="mono-sm faint" style={{ marginTop: 5 }}>
                        {dialog.plan.physicalTable || dialog.plan.table} · matches{' '}
                        {dialog.plan.affectedRowCount ?? '?'} row(s)
                      </div>
                    </div>
                  </div>

                  {/* Show current → proposed diff when available */}
                  {dialog.plan.preview?.current && dialog.plan.preview?.proposed ? (
                    <div style={{ display: 'flex', gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div className="faint mono-sm" style={{ marginBottom: 4 }}>
                          Current:
                        </div>
                        <pre className="logbox" style={{ maxHeight: 100, fontSize: 11 }}>
                          {JSON.stringify(dialog.plan.preview.current, null, 2)}
                        </pre>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="faint mono-sm" style={{ marginBottom: 4 }}>
                          Proposed:
                        </div>
                        <pre className="logbox" style={{ maxHeight: 100, fontSize: 11 }}>
                          {JSON.stringify(dialog.plan.preview.proposed, null, 2)}
                        </pre>
                      </div>
                    </div>
                  ) : null}

                  {/* Show the planned SQL if the backend includes it */}
                  {dialog.plan.sql ? (
                    <>
                      <div className="faint mono-sm">The exact statement that will run:</div>
                      <pre className="logbox" style={{ maxHeight: 120 }}>
                        {dialog.plan.sql}
                      </pre>
                    </>
                  ) : null}

                  {/* Typed confirmation for destructive actions */}
                  {isDelete ? (
                    <div className="stack-sm">
                      <label className="rail-label" htmlFor="uat-dlg-typed">
                        Type{' '}
                        <strong>
                          {dialog.plan.requiresConfirmationText || dialog.row.id}
                        </strong>{' '}
                        below to enable the button
                      </label>
                      <input
                        id="uat-dlg-typed"
                        type="text"
                        autoComplete="off"
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                      />
                    </div>
                  ) : null}

                  <div className="mono-sm faint" style={{ marginTop: 4 }}>
                    Token expires in {dialog.plan.expiresInSeconds || 600}s
                  </div>
                </>
              )}
            </div>

            <div className="modal-foot">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setDialog(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={
                  dialog.actionDef.destructive ? 'btn btn-danger' : 'btn btn-primary'
                }
                disabled={!dialog.plan || dialog.planError || (isDelete && !typedOk) || busy}
                onClick={confirm}
              >
                {isDelete
                  ? 'Delete permanently'
                  : dialog.actionDef.destructive
                    ? 'Yes, run it'
                    : 'Apply change'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ------------------------------------------------- who did what */}
      <div className="panel" style={{ marginTop: 10 }}>
        <div className="panel-head">
          <span>Recent activity</span>
          <span className="faint mono-sm" style={{ fontWeight: 400 }}>
            last {audit.length} change{audit.length === 1 ? '' : 's'} on UAT
          </span>
          <span className="topbar-spacer" />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setAuditOpen((open) => !open)}
          >
            {auditOpen ? 'hide' : 'show'}
          </button>
        </div>

        {auditOpen ? (
          audit.length === 0 ? (
            <div className="empty">No changes recorded yet.</div>
          ) : (
            <div className="ops-table">
              {audit.map((entry, i) => {
                const { what, where } = describeEntry(entry);
                return (
                  <div
                    className="ops-row"
                    key={`${entry.at}-${i}`}
                    style={{ gridTemplateColumns: '120px 1fr 150px 90px' }}
                  >
                    <span className="ops-cell" title={entry.user}>
                      <strong>{entry.user}</strong>
                    </span>
                    <span className="ops-cell" title={entry.id || ''}>
                      {entry.op === 'plan' ? 'previewed ' : ''}
                      {what}
                      {entry.ok ? null : (
                        <span className="tag tag-danger" style={{ marginLeft: 6 }}>
                          failed
                        </span>
                      )}
                    </span>
                    <span className="ops-cell faint">{where}</span>
                    <span className="ops-cell faint" title={entry.at}>
                      {sinceLabel(entry.at)}
                    </span>
                  </div>
                );
              })}
            </div>
          )
        ) : null}
      </div>

      <JsonDrawer
        open={Boolean(viewRow)}
        title={
          viewRow
            ? `${stateGroup} · ${TABLE_LABELS[tableKey]} · ${viewRow.custId || viewRow.id}`
            : ''
        }
        value={viewRow}
        onClose={() => setViewRow(null)}
      />
    </>
  );
}

/**
 * UAT Operations proxy — forwards requests to the KCC UAT backend.
 *
 * The browser cannot call the KCC UAT host directly because of CORS, so every
 * request from the UATOpsConsole component goes through this proxy.
 *
 *   GET  /api/uat-ops/config       →  GET  <UAT_OPS_BASE>/config
 *   POST /api/uat-ops/search       →  POST <UAT_BASE>/search
 *   POST /api/uat-ops/view-json    →  POST <UAT_BASE>/view-json
 *   POST /api/uat-ops/plan         →  POST <UAT_BASE>/plan
 *   POST /api/uat-ops/execute      →  POST <UAT_BASE>/execute
 */

import { requireSession } from '@/lib/session-server';
import { maskForLog } from '@/lib/ops-actions';
import { withEncryption } from '@/lib/secure-route';

/**
 * A log line that cannot leak a payload.
 *
 * `JSON.stringify(body).slice(0, 200)` was unsafe by construction: the body's
 * sensitive fields are not fixed, and an Aadhaar search wrote the number
 * straight into the log that /api/ops goes out of its way to mask. Only known
 * non-sensitive fields are named here, and the search value goes through the
 * same mask /api/ops uses.
 */
function describeBody(body) {
  if (!body || typeof body !== 'object') return '';
  const parts = [];
  for (const key of ['state', 'table', 'action', 'searchField', 'limit', 'offset']) {
    if (body[key] !== undefined) parts.push(`${key}=${body[key]}`);
  }
  if (body.searchValue !== undefined) {
    parts.push(`searchValue=${maskForLog(body.searchField, body.searchValue)}`);
  }
  return parts.join(' ');
}

export const runtime = 'nodejs';

/**
 * Where the UAT backend lives — read from the environment, never hardcoded.
 *
 * `UAT_OPS_BASE` is set in .env.local on each box, which is gitignored, so the
 * bank's internal hostname is not carried around in the repository. There is
 * deliberately no default: a fallback URL here would be the one nobody
 * remembers to override.
 *
 * The `uat` infix check is the part that must not be dropped. The production
 * host is the same name without that infix, so a three-character slip in an
 * env file would point this console's delete actions at live customer data.
 * Hardcoding the URL used to make that impossible; now that the value is
 * configurable, this check is what stands in its place.
 *
 * The `/v1` prefix belongs in the value. The bank's gateway routes `/v1/...`
 * to the backend (the ETB/NTB frontends reach it that way), whereas a bare
 * `/operations` path is not known to be mapped there — ubi-backend serves the
 * operations router on both, but only `/v1` is proven to survive the gateway.
 *
 * Resolved per request rather than at module load, so an unset variable
 * surfaces as a readable error on the screen that needs it instead of a build
 * that fails or a process that will not start.
 */
function uatBase() {
  const raw = (process.env.UAT_OPS_BASE || '').trim().replace(/\/+$/, '');
  if (!raw) {
    throw new Error('UAT_OPS_BASE is not set — add it to .env.local (see .env.local.example)');
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error('UAT_OPS_BASE is not a valid URL');
  }

  if (!/uat/i.test(parsed.hostname)) {
    throw new Error(
      'UAT_OPS_BASE does not point at a UAT host — refusing, because this console deletes rows'
    );
  }

  return raw;
}

/** Build the upstream URL from the catch-all path segments. */
function upstreamUrl(pathSegments) {
  return `${uatBase()}/${pathSegments.join('/')}`;
}

/**
 * The 500 for a box that was never configured. Returned rather than thrown so
 * the screen says what is wrong instead of showing a blank error boundary.
 */
function misconfigured(err) {
  console.error('[uat-ops] misconfigured:', err.message);
  return Response.json({ error: err.message }, { status: 500 });
}

async function handleGET(request, { params }) {
  const { session, response } = await requireSession();
  if (!session) return response;

  const { path } = await params;

  let url;
  try {
    url = upstreamUrl(path);
  } catch (err) {
    return misconfigured(err);
  }

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    let data;
    try {
      data = await res.json();
    } catch {
      const text = await res.text();
      return Response.json(
        { error: `UAT backend returned non-JSON: ${text.slice(0, 200)}` },
        { status: 502 }
      );
    }

    return Response.json(data, { status: res.status });
  } catch (err) {
    console.error(`[uat-ops] GET ${url} failed:`, err.message);
    return Response.json(
      { error: `Cannot reach UAT backend: ${err.message}` },
      { status: 502 }
    );
  }
}

async function handlePOST(request, { params }) {
  const { session, response } = await requireSession();
  if (!session) return response;

  const { path } = await params;

  let url;
  try {
    url = upstreamUrl(path);
  } catch (err) {
    return misconfigured(err);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Malformed request body' }, { status: 400 });
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    let data;
    try {
      data = await res.json();
    } catch {
      const text = await res.text();
      return Response.json(
        { error: `UAT backend returned non-JSON: ${text.slice(0, 200)}` },
        { status: 502 }
      );
    }

    console.log(`[uat-ops] POST ${path.join('/')} user=${session.username} ${describeBody(body)}`);

    return Response.json(data, { status: res.status });
  } catch (err) {
    console.error(`[uat-ops] POST ${url} failed:`, err.message);
    return Response.json(
      { error: `Cannot reach UAT backend: ${err.message}` },
      { status: 502 }
    );
  }
}

/*
 * Wrapped like the local routes: this proxy returns the same applicant rows,
 * so leaving it outside the encrypted channel would have made
 * OPS_ENCRYPTION=required a guarantee that quietly did not hold on this screen.
 */
export const GET = withEncryption(handleGET);
export const POST = withEncryption(handlePOST);

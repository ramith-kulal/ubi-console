/**
 * UAT Operations proxy — forwards requests to the KCC UAT backend.
 *
 * The browser cannot call the KCC UAT host directly because of CORS, so every
 * request from the UATOpsConsole component goes through this proxy.
 *
 *   GET  /api/uat-ops/config       →  GET  <UAT_BASE>/config
 *   POST /api/uat-ops/search       →  POST <UAT_BASE>/search
 *   POST /api/uat-ops/view-json    →  POST <UAT_BASE>/view-json
 *   POST /api/uat-ops/plan         →  POST <UAT_BASE>/plan
 *   POST /api/uat-ops/execute      →  POST <UAT_BASE>/execute
 */

import { requireSession } from '@/lib/session-server';
import { maskForLog } from '@/lib/ops-actions';
import { withEncryption } from '@/lib/secure-route';
import { isAudited, recordUatOperation } from '@/lib/uat-audit';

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
 * The real KCC UAT instance. The host must always carry the `uat` infix — the
 * production host is the same name without it, so a three-character slip here
 * would point this console's delete actions at live customer data.
 *
 * The `/v1` prefix is deliberate. The bank's gateway routes `/v1/...` to the
 * backend (the ETB/NTB frontends reach it that way), whereas a bare
 * `/operations` path is not known to be mapped there. ubi-backend mounts the
 * operations router on both `/operations` and `/v1/operations`, and both skip
 * the ECDH and JWT middleware, so either works against the backend directly —
 * only `/v1` is proven to survive the gateway.
 */
const UAT_BASE = 'https://kccnewuat.unionbankofindia.bank.in/v1/operations';

/** Build the upstream URL from the catch-all path segments. */
function upstreamUrl(pathSegments) {
  const sub = pathSegments.join('/');
  return `${UAT_BASE}/${sub}`;
}

async function handleGET(request, { params }) {
  const { session, response } = await requireSession();
  if (!session) return response;

  const { path } = await params;
  const url = upstreamUrl(path);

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
  const url = upstreamUrl(path);

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Malformed request body' }, { status: 400 });
  }

  /*
   * What the operation actually was.
   *
   * /execute posts only `{ confirmToken }` — the action, table and row are
   * known to the browser and to nothing else by then, so an audit entry built
   * from the body alone reads "ramith ran execute" and answers nothing. The
   * caller sends them as x-ops-* headers instead of in the body, because the
   * body is forwarded upstream verbatim and the backend's contract is not ours
   * to extend. This proxy builds its own upstream headers, so these never leave
   * the box.
   */
  const context = {
    action: request.headers.get('x-ops-action') || undefined,
    state: request.headers.get('x-ops-state') || undefined,
    table: request.headers.get('x-ops-table') || undefined,
    id: request.headers.get('x-ops-id') || undefined,
  };

  // Only the operations that change something are recorded; see lib/uat-audit.js.
  const audited = isAudited(path);
  const startedAt = Date.now();
  const op = path[path.length - 1];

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
      if (audited) {
        await recordUatOperation({
          op,
          user: session.username,
          body,
          context,
          status: res.status,
          ok: false,
          elapsedMs: Date.now() - startedAt,
          error: 'UAT backend returned non-JSON',
        });
      }
      return Response.json(
        { error: `UAT backend returned non-JSON: ${text.slice(0, 200)}` },
        { status: 502 }
      );
    }

    console.log(`[uat-ops] POST ${path.join('/')} user=${session.username} ${describeBody(body)}`);

    if (audited) {
      // A refused change is worth recording too — "they tried" is half the
      // story anyone asks for afterwards.
      await recordUatOperation({
        op,
        user: session.username,
        body,
        context,
        status: res.status,
        ok: res.ok,
        elapsedMs: Date.now() - startedAt,
        error: res.ok ? null : data?.error || data?.message || null,
      });
    }

    return Response.json(data, { status: res.status });
  } catch (err) {
    console.error(`[uat-ops] POST ${url} failed:`, err.message);
    if (audited) {
      await recordUatOperation({
        op,
        user: session.username,
        body,
        status: null,
        ok: false,
        elapsedMs: Date.now() - startedAt,
        error: `Cannot reach UAT backend: ${err.message}`,
      });
    }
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

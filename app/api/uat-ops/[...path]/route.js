/**
 * UAT Operations proxy — forwards requests to the UAT backend.
 *
 * The browser cannot call http://3.7.233.228:8081 directly because of CORS, so
 * every request from the UATOpsConsole component goes through this proxy.
 *
 *   GET  /api/uat-ops/config       →  GET  http://3.7.233.228:8081/operations/config
 *   POST /api/uat-ops/search       →  POST http://3.7.233.228:8081/operations/search
 *   POST /api/uat-ops/view-json    →  POST http://3.7.233.228:8081/operations/view-json
 *   POST /api/uat-ops/plan         →  POST http://3.7.233.228:8081/operations/plan
 *   POST /api/uat-ops/execute      →  POST http://3.7.233.228:8081/operations/execute
 */

import { requireSession } from '@/lib/session-server';

export const runtime = 'nodejs';

const UAT_BASE = 'http://3.7.233.228:8081/operations';

/** Build the upstream URL from the catch-all path segments. */
function upstreamUrl(pathSegments) {
  const sub = pathSegments.join('/');
  return `${UAT_BASE}/${sub}`;
}

export async function GET(request, { params }) {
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

export async function POST(request, { params }) {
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

    console.log(
      `[uat-ops] POST ${path.join('/')} user=${session.username}`,
      JSON.stringify(body).slice(0, 200)
    );

    return Response.json(data, { status: res.status });
  } catch (err) {
    console.error(`[uat-ops] POST ${url} failed:`, err.message);
    return Response.json(
      { error: `Cannot reach UAT backend: ${err.message}` },
      { status: 502 }
    );
  }
}

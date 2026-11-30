import { requireSession } from '@/lib/session-server';
import { MAX_ENTRIES, readUatAudit } from '@/lib/uat-audit';

export const runtime = 'nodejs';

/**
 * GET /api/uat-audit — who did what on UAT, newest first.
 *
 * Deliberately NOT under /api/uat-ops/: that path is a catch-all proxy, so
 * anything added beneath it would be forwarded upstream as an operation rather
 * than handled here.
 *
 * Read-only, and there is no endpoint that writes or clears the trail from the
 * browser. Entries are written by the proxy as a side effect of the operation
 * they describe, which is the only way a record is worth anything: a log a
 * caller can edit is a log that proves nothing.
 */
export async function GET(request) {
  const { session, response } = await requireSession();
  if (!session) return response;

  const requested = Number(new URL(request.url).searchParams.get('limit'));
  const limit = Number.isFinite(requested) && requested > 0 ? requested : MAX_ENTRIES;

  return Response.json({
    ok: true,
    max: MAX_ENTRIES,
    entries: await readUatAudit(limit),
  });
}

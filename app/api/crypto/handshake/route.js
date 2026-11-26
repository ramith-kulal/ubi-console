import { requireSession } from '@/lib/session-server';
import { performKeyExchange } from '@/lib/ecdh';
import { createSession } from '@/lib/ecdh-store';

export const runtime = 'nodejs';

/**
 * POST /api/crypto/handshake — bootstrap an encrypted channel.
 *
 *   1. The client generates an ephemeral P-256 pair and sends its public key.
 *   2. The server generates its own ephemeral pair, agrees the shared secret,
 *      and derives a 32-byte AES key through HKDF.
 *   3. The server stores the key against a freshly minted session id, bound to
 *      the caller's logged-in session, and replies with its public key.
 *   4. The client derives the identical key from the same inputs.
 *
 * The AES key itself never crosses the wire in either direction — both sides
 * compute it. That is the whole point of key agreement, and it is why the
 * response can be sent in the clear.
 *
 * Authenticated on purpose: there is no reason to let an unauthenticated caller
 * make the server do elliptic-curve work, and binding the crypto session to a
 * login is what stops one browser from adopting another's channel.
 */
export async function POST(request) {
  const { session, response } = await requireSession();
  if (!session) return response;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Malformed request body' }, { status: 400 });
  }

  const clientPublicKey = body?.clientPublicKey;
  if (typeof clientPublicKey !== 'string' || !clientPublicKey) {
    return Response.json(
      { error: 'clientPublicKey is required', code: 'ECDH_INVALID_INPUT' },
      { status: 400 }
    );
  }

  try {
    const { serverPublicKey, aesKey } = performKeyExchange(clientPublicKey);
    const { sessionId, expiresInMs } = createSession(aesKey, session.sid);

    console.log(`[ecdh] handshake ok user=${session.username} sid=${session.sid}`);

    return Response.json({ ok: true, sessionId, serverPublicKey, expiresInMs });
  } catch (err) {
    // performKeyExchange throws when the point is malformed or off-curve —
    // which is exactly the case worth refusing rather than working around.
    console.error(`[ecdh] handshake refused: ${err.message}`);
    return Response.json(
      {
        error: 'Key exchange failed — clientPublicKey is not a valid P-256 point',
        code: 'ECDH_KEY_EXCHANGE_FAILED',
      },
      { status: 400 }
    );
  }
}

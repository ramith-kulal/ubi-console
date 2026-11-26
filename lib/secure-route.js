/**
 * secure-route.js — wrap a route handler so its request and response bodies
 * travel encrypted.
 *
 * Usage, on a route that already exists:
 *
 *   export const POST = withEncryption(async (request) => { … })
 *
 * The handler is untouched: it still calls `request.json()` and still returns
 * `Response.json(...)`. The wrapper swaps the body underneath it on the way in
 * and re-wraps it on the way out, so no handler has to know this exists.
 *
 * ── Wire format (identical to ubi-backend) ─────────────────────────────────
 *
 *   header   x-session-id: <id from POST /api/crypto/handshake>
 *   request  { iv, data, tag }                       — hex, AES-256-GCM
 *   response { encrypted: true, payload: { iv, data, tag } }
 *
 * ── Modes, via OPS_ENCRYPTION ──────────────────────────────────────────────
 *
 *   optional (default) — encrypt when the caller brings a session, otherwise
 *                        serve plaintext. Keeps curl, scripts and the existing
 *                        UI working while the browser gets encrypted bodies.
 *   required           — refuse any request without a live crypto session.
 *   off                — passthrough.
 *
 * Be clear-eyed about `optional`: a caller can simply decline to encrypt, so in
 * that mode this is payload hygiene — keeping Aadhaar and PAN out of the
 * network panel, local proxies and anything that logs bodies — and NOT an
 * access control. Authentication is the JWT; this is confidentiality on top.
 * `required` is the mode that actually forecloses plaintext, at the cost of
 * every non-browser client needing to perform a handshake.
 */

import { getSession } from './session-server';
import { decrypt, encryptJson, isEnvelope } from './ecdh';
import { getSessionKey } from './ecdh-store';

const MODE = (process.env.OPS_ENCRYPTION || 'optional').toLowerCase();

const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function refuse(code, message, status = 401) {
  return Response.json({ error: message, code }, { status });
}

export function withEncryption(handler) {
  if (MODE === 'off') return handler;

  return async (request, ctx) => {
    const sessionId = request.headers.get('x-session-id');

    // The crypto session is bound to the login, so the JWT has to be read
    // before the key can be resolved. requireSession() in the handler will do
    // this again; it is a cookie read and a signature check, not a round trip.
    const session = await getSession();
    const aesKey = sessionId ? getSessionKey(sessionId, session?.sid) : null;

    if (MODE === 'required' && !aesKey) {
      return refuse(
        sessionId ? 'ECDH_SESSION_EXPIRED' : 'ECDH_SESSION_MISSING',
        sessionId
          ? 'Encrypted session not found or expired — run POST /api/crypto/handshake again'
          : 'x-session-id header is required — perform a key exchange first'
      );
    }

    let inner = request;

    /* ------------------------------------------------------ request in */
    if (METHODS_WITH_BODY.has(request.method)) {
      let raw = '';
      try {
        raw = await request.text();
      } catch {
        raw = '';
      }

      let decoded = raw;

      if (raw) {
        let parsed = null;
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = null;
        }

        if (isEnvelope(parsed)) {
          if (!aesKey) {
            return refuse(
              'ECDH_SESSION_MISSING',
              'Body is encrypted but no usable crypto session was presented'
            );
          }
          try {
            decoded = decrypt(parsed, aesKey);
          } catch (err) {
            // A failed tag means the ciphertext was altered. Never fall back to
            // treating it as plaintext — that would be acting on data an
            // attacker chose.
            console.error(`[ecdh] request decrypt failed: ${err.message}`);
            return refuse(
              'ECDH_DECRYPT_FAILED',
              'Encrypted payload could not be decrypted — it may have been tampered with',
              400
            );
          }
        } else if (MODE === 'required') {
          return refuse(
            'ECDH_PLAINTEXT_REFUSED',
            'This endpoint requires an encrypted body',
            400
          );
        }
      }

      // Hand the handler a request whose body is the plaintext. Content-Length
      // described the ciphertext and would now be a lie, so it is dropped and
      // left to the runtime to recompute.
      const headers = new Headers(request.headers);
      headers.delete('content-length');
      headers.set('content-type', 'application/json');

      inner = new Request(request.url, {
        method: request.method,
        headers,
        body: decoded || undefined,
      });
    }

    const response = await handler(inner, ctx);

    /* ----------------------------------------------------- response out */
    if (!aesKey || !response) return response;

    const contentType = response.headers.get('content-type') || '';
    // Only JSON is wrapped. A stream (the deploy log uses SSE) or a file would
    // be broken by buffering it into one envelope.
    if (!contentType.includes('application/json')) return response;

    let text;
    try {
      text = await response.clone().text();
    } catch {
      return response;
    }
    if (!text) return response;

    let value;
    try {
      value = JSON.parse(text);
    } catch {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.delete('content-length');

    return new Response(JSON.stringify({ encrypted: true, payload: encryptJson(value, aesKey) }), {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };
}

/** What mode the server is in — surfaced to the client so it can adapt. */
export function encryptionMode() {
  return MODE;
}

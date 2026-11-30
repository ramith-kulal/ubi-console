'use client';

/**
 * secureFetch — fetch(), with the body encrypted both ways.
 *
 * Drop-in for `fetch` on this app's own API: same arguments, same Response
 * shape back. Call sites keep doing `await res.json()` and never see an
 * envelope.
 *
 * ── The handshake ──────────────────────────────────────────────────────────
 *
 * Performed once, lazily, on the first encrypted call, and shared by every
 * caller after that (`handshakeInFlight` collapses a burst of parallel
 * requests into a single key exchange rather than one per call):
 *
 *   1. Generate an ephemeral P-256 pair in WebCrypto. The private key is
 *      non-extractable, so nothing — including this module — can read it back
 *      out of the browser.
 *   2. Send the public key to /api/crypto/handshake, get the server's back.
 *   3. deriveBits gives the ECDH shared secret, HKDF-SHA256 with the same salt
 *      and info as lib/ecdh.js turns it into the same 32-byte AES key the
 *      server derived. The key itself never travels.
 *
 * ── When crypto.subtle is not there ────────────────────────────────────────
 *
 * WebCrypto needs a secure context. http://127.0.0.1 and http://localhost
 * qualify, which is how this app is reached — but someone browsing to it by
 * LAN IP over plain HTTP gets no `crypto.subtle` at all. Rather than break the
 * console, this falls back to plain fetch and says so once in the log. If the
 * server is in `required` mode it will refuse those requests, which is the
 * correct and visible failure.
 */

const HANDSHAKE_URL = '/api/crypto/handshake';

/** Must match HKDF_SALT / HKDF_INFO in lib/ecdh.js, or nothing decrypts. */
const HKDF_SALT = 'ecdh-salt-v1';
const HKDF_INFO = 'aes-256-gcm-key';

let session = null; // { sessionId, aesKey }
let handshakeInFlight = null;
let warnedNoSubtle = false;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function subtle() {
  return typeof globalThis.crypto !== 'undefined' ? globalThis.crypto.subtle : undefined;
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return out;
}

/* ------------------------------------------------------------- handshake */

async function performHandshake() {
  const sub = subtle();
  if (!sub) return null;

  // extractable: false — the private key cannot be exported, by anyone.
  const pair = await sub.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, [
    'deriveBits',
  ]);

  const rawPublic = await sub.exportKey('raw', pair.publicKey); // 65 bytes, 0x04 prefixed

  const res = await fetch(HANDSHAKE_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ clientPublicKey: toHex(rawPublic) }),
  });
  if (!res.ok) {
    const { code } = await res.json().catch(() => ({}));
    console.warn(`[secureFetch] handshake refused (HTTP ${res.status}${code ? ' ' + code : ''})`);
    return null;
  }

  const data = await res.json();
  if (!data?.sessionId || !data?.serverPublicKey) {
    console.warn('[secureFetch] handshake response was missing a key or a session id');
    return null;
  }

  const serverKey = await sub.importKey(
    'raw',
    fromHex(data.serverPublicKey),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  // The X coordinate of the shared point. NOT a key on its own — it is not
  // uniformly distributed, which is exactly what HKDF below fixes.
  const sharedBits = await sub.deriveBits({ name: 'ECDH', public: serverKey }, pair.privateKey, 256);

  const hkdfKey = await sub.importKey('raw', sharedBits, 'HKDF', false, ['deriveBits']);
  const keyBytes = await sub.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: encoder.encode(HKDF_SALT),
      info: encoder.encode(HKDF_INFO),
    },
    hkdfKey,
    256
  );

  const aesKey = await sub.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);

  return { sessionId: data.sessionId, aesKey };
}

/** One handshake, however many callers ask for it at once. */
async function ensureSession() {
  if (session) return session;

  if (!subtle()) {
    if (!warnedNoSubtle) {
      warnedNoSubtle = true;
      console.warn(
        '[secureFetch] crypto.subtle unavailable (not a secure context) — ' +
          'request bodies will be sent in plaintext.'
      );
    }
    return null;
  }

  if (!handshakeInFlight) {
    handshakeInFlight = performHandshake()
      .catch((err) => {
        console.warn(`[secureFetch] handshake failed: ${err.message}`);
        return null;
      })
      .finally(() => {
        handshakeInFlight = null;
      });
  }

  session = await handshakeInFlight;
  return session;
}

/** Throw the key away so the next call negotiates a fresh one. */
export function resetSecureSession() {
  session = null;
}

/* ------------------------------------------------------------ the crypto */

async function sealed(plaintext, aesKey) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const sealedBuf = new Uint8Array(
    await subtle().encrypt({ name: 'AES-GCM', iv, tagLength: 128 }, aesKey, encoder.encode(plaintext))
  );

  // WebCrypto returns ciphertext||tag in one buffer; Node's GCM API keeps them
  // apart. Split here so the wire shape matches lib/ecdh.js exactly.
  const tag = sealedBuf.slice(sealedBuf.length - 16);
  const data = sealedBuf.slice(0, sealedBuf.length - 16);

  return { iv: toHex(iv), data: toHex(data), tag: toHex(tag) };
}

async function opened(envelope, aesKey) {
  const data = fromHex(envelope.data);
  const tag = fromHex(envelope.tag);

  const joined = new Uint8Array(data.length + tag.length);
  joined.set(data, 0);
  joined.set(tag, data.length);

  const plain = await subtle().decrypt(
    { name: 'AES-GCM', iv: fromHex(envelope.iv), tagLength: 128 },
    aesKey,
    joined
  );
  return decoder.decode(plain);
}

/* -------------------------------------------------------------- the call */

async function callOnce(url, init, current) {
  const options = { ...init };
  const headers = new Headers(options.headers || {});

  if (current) {
    headers.set('x-session-id', current.sessionId);

    if (typeof options.body === 'string' && options.body) {
      headers.set('content-type', 'application/json');
      options.body = JSON.stringify(await sealed(options.body, current.aesKey));
    }
  }

  options.headers = headers;
  const res = await fetch(url, options);

  if (!current) return res;

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return res;

  const text = await res.clone().text();
  if (!text) return res;

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return res;
  }

  if (!parsed?.encrypted || !parsed.payload) return res;

  const plaintext = await opened(parsed.payload, current.aesKey);

  // Rebuilt rather than mutated: a Response body is read-once, and handing the
  // caller something they can `.json()` normally is the whole point.
  return new Response(plaintext, {
    status: res.status,
    statusText: res.statusText,
    headers: res.headers,
  });
}

/**
 * fetch(), encrypted when it can be.
 *
 * Retries exactly once on a dead crypto session — keys expire after an hour and
 * a long-open tab would otherwise start failing for a reason the operator has
 * no way to act on. Any other failure is handed back untouched.
 */
export default async function secureFetch(url, init = {}) {
  const current = await ensureSession();

  let res = await callOnce(url, init, current);

  if (current && res.status === 401) {
    const text = await res.clone().text();
    if (text.includes('ECDH_SESSION_EXPIRED') || text.includes('ECDH_SESSION_MISSING')) {
      resetSecureSession();
      const fresh = await ensureSession();
      // If the re-handshake failed, hand back the original 401 rather than
      // retrying in the clear. A visible failure beats a silent downgrade that
      // puts PII on the wire exactly when the channel is known to be broken.
      if (!fresh) return res;
      res = await callOnce(url, init, fresh);
    }
  }

  return res;
}

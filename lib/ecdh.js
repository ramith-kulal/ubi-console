/**
 * ecdh.js — ephemeral key agreement and authenticated encryption for request
 * and response bodies.
 *
 * ── Why, honestly ──────────────────────────────────────────────────────────
 *
 * This console is bound to 127.0.0.1 and reached over an SSH tunnel, so the
 * transport is already encrypted and this is NOT protecting bodies from a
 * network attacker. What it does buy:
 *
 *   - Rows from this console carry Aadhaar, PAN and credit data. Encrypting
 *     bodies keeps that out of the browser's network panel, out of any local
 *     debugging proxy, and out of anything that logs HTTP bodies on the box.
 *   - It matches what ubi-backend already does for its own API, byte for byte
 *     (same curve, same HKDF salt and info, same AES mode, same wire shape), so
 *     there is one scheme to understand across the two codebases rather than
 *     two.
 *
 * What it does NOT buy, and nobody should think otherwise: the browser holds
 * the key, so this is not end-to-end secrecy against anyone who controls the
 * browser, and it is not an access control. Authentication is the JWT in
 * lib/auth.js; this is confidentiality for payloads in transit.
 *
 * ── The scheme ─────────────────────────────────────────────────────────────
 *
 *   1. Both sides generate an ephemeral P-256 key pair — fresh per session, so
 *      compromising one session's key tells you nothing about any other.
 *   2. ECDH gives a shared secret (the X coordinate of the shared point). That
 *      is NOT a key: it is not uniformly distributed and must not be used raw.
 *   3. HKDF-SHA256 (RFC 5869) with a fixed salt and info compresses it into a
 *      32-byte key that is indistinguishable from random.
 *   4. AES-256-GCM carries each payload. GCM is AEAD, so it gives integrity as
 *      well as secrecy — without the tag, an attacker could flip bits in the
 *      ciphertext and the server would decrypt attacker-chosen plaintext.
 *
 * Mirrors ubi-backend/src/services/ecdh-crypto.js. If you change SALT or INFO
 * here, every client re-deriving a key from the same shared secret gets a
 * different one, and nothing decrypts.
 */

import crypto from 'node:crypto';

/** Identical to ubi-backend's CONSTANTS.ECDH — do not drift. */
export const ECDH_CURVE = 'prime256v1'; // NIST P-256
export const HKDF_SALT = 'ecdh-salt-v1';
export const HKDF_INFO = 'aes-256-gcm-key';
export const AES_KEY_BYTES = 32;

/**
 * Uncompressed P-256 point: 0x04 prefix + X (32 bytes) + Y (32 bytes)
 * = 65 bytes = 130 hex characters.
 */
export const UNCOMPRESSED_P256_RE = /^04[0-9a-fA-F]{128}$/;

/**
 * HKDF-SHA256, via Node's own implementation.
 *
 * The backend hand-rolls this for Node 14 compatibility; this box runs a modern
 * Node, so the vetted primitive is used instead. Both are RFC 5869 and produce
 * identical bytes for identical inputs — tests/ecdh.test.js pins that against
 * the RFC's own test vector so the two implementations cannot silently diverge.
 */
export function hkdf(ikm, salt = HKDF_SALT, info = HKDF_INFO, length = AES_KEY_BYTES) {
  return Buffer.from(
    crypto.hkdfSync('sha256', ikm, Buffer.from(salt, 'utf8'), Buffer.from(info, 'utf8'), length)
  );
}

/**
 * Generate a fresh ephemeral server key pair, agree a secret with the client's
 * public key, and derive the AES key.
 *
 * Throws if the client's public key is not a valid point on P-256 — which is
 * the check that matters. Accepting an off-curve or small-order point is how
 * invalid-curve attacks recover a private key, and `computeSecret` refusing is
 * what stops that here.
 */
export function performKeyExchange(clientPublicKeyHex) {
  if (!UNCOMPRESSED_P256_RE.test(String(clientPublicKeyHex || ''))) {
    throw new Error('clientPublicKey must be a 130-char uncompressed P-256 point starting with 04');
  }

  const ecdh = crypto.createECDH(ECDH_CURVE);
  ecdh.generateKeys(); // fresh every time — never reused across sessions

  const serverPublicKey = ecdh.getPublicKey('hex');
  const sharedSecret = ecdh.computeSecret(Buffer.from(clientPublicKeyHex, 'hex'));

  return { serverPublicKey, aesKey: hkdf(sharedSecret) };
}

/* ------------------------------------------------ authenticated encryption */

/** True if a parsed body looks like one of our envelopes. */
export function isEnvelope(value) {
  return Boolean(
    value &&
      typeof value === 'object' &&
      typeof value.iv === 'string' &&
      typeof value.data === 'string' &&
      typeof value.tag === 'string'
  );
}

/**
 * Encrypt a UTF-8 string. Returns { iv, data, tag } as hex.
 *
 * A fresh 12-byte IV per call, and that is not a preference. Reusing an IV with
 * the same key under GCM leaks the XOR of the two plaintexts and lets an
 * attacker forge tags — it is the one mistake that turns this from AEAD into
 * nothing at all.
 */
export function encrypt(plaintext, aesKey) {
  const iv = crypto.randomBytes(12); // 96-bit, per NIST SP 800-38D
  const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv);
  const ciphertext = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);

  return {
    iv: iv.toString('hex'),
    data: ciphertext.toString('hex'),
    tag: cipher.getAuthTag().toString('hex'),
  };
}

/**
 * Decrypt an envelope. THROWS if the tag does not verify.
 *
 * That throw is a feature and must never be softened into a warning: a failed
 * tag means the ciphertext was altered, and continuing would mean acting on
 * data an attacker chose.
 */
export function decrypt(envelope, aesKey) {
  if (!isEnvelope(envelope)) throw new Error('Not an encrypted envelope');

  const iv = Buffer.from(envelope.iv, 'hex');
  const tag = Buffer.from(envelope.tag, 'hex');

  // Length-check before handing to OpenSSL: a 0-byte IV is accepted by some
  // stacks and is catastrophic, and a short tag weakens forgery resistance.
  if (iv.length !== 12) throw new Error('IV must be 12 bytes');
  if (tag.length !== 16) throw new Error('Auth tag must be 16 bytes');

  const decipher = crypto.createDecipheriv('aes-256-gcm', aesKey, iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([
    decipher.update(Buffer.from(envelope.data, 'hex')),
    decipher.final(),
  ]).toString('utf8');
}

/** Convenience: JSON in, envelope out. */
export function encryptJson(value, aesKey) {
  return encrypt(JSON.stringify(value), aesKey);
}

/** Convenience: envelope in, parsed JSON out. */
export function decryptJson(envelope, aesKey) {
  return JSON.parse(decrypt(envelope, aesKey));
}

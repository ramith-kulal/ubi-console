/**
 * ecdh.test.js — key agreement and AEAD.
 *
 * The properties that matter, in order of how badly they fail:
 *   - two sides must derive the SAME key, or nothing works at all;
 *   - two different sessions must derive DIFFERENT keys, or the whole point of
 *     ephemeral agreement is gone;
 *   - a tampered ciphertext must throw, never decrypt — GCM's tag is the only
 *     thing standing between this and an attacker choosing our plaintext;
 *   - the IV must differ every time, because IV reuse under GCM is total loss.
 */

import crypto from 'node:crypto';
import { describe, it, expect } from './harness.js';
import {
  HKDF_INFO,
  HKDF_SALT,
  UNCOMPRESSED_P256_RE,
  decrypt,
  decryptJson,
  encrypt,
  encryptJson,
  hkdf,
  isEnvelope,
  performKeyExchange,
} from '../lib/ecdh.js';

/** A client side, so the test agrees a key the way a browser would. */
function clientSide() {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  return {
    publicKeyHex: ecdh.getPublicKey('hex'),
    derive(serverPublicKeyHex) {
      return hkdf(ecdh.computeSecret(Buffer.from(serverPublicKeyHex, 'hex')));
    },
  };
}

describe('ecdh: HKDF', () => {
  it('matches RFC 5869 test case 1', () => {
    // The RFC's own vector. If Node's hkdfSync ever diverged from the manual
    // implementation ubi-backend uses, the two codebases would derive
    // different keys from the same secret and every payload would fail to
    // decrypt — with no obvious cause. This pins it.
    const ikm = Buffer.from('0b'.repeat(22), 'hex');
    const salt = Buffer.from('000102030405060708090a0b0c', 'hex');
    const info = Buffer.from('f0f1f2f3f4f5f6f7f8f9', 'hex');
    const expected =
      '3cb25f25faacd57a90434f64d0362f2a' +
      '2d2d0a90cf1a5a4c5db02d56ecc4c5bf' +
      '34007208d5b887185865';

    const okm = Buffer.from(
      crypto.hkdfSync('sha256', ikm, salt, info, 42)
    ).toString('hex');
    expect(okm).toBe(expected);
  });

  it('produces a 32-byte key', () => {
    expect(hkdf(Buffer.from('any shared secret')).length).toBe(32);
  });

  it('is a pure function of its inputs', () => {
    const ikm = Buffer.from('same secret every time');
    expect(hkdf(ikm).toString('hex')).toBe(hkdf(ikm).toString('hex'));
  });

  it('gives a completely different key if the salt or info changes', () => {
    const ikm = Buffer.from('same secret every time');
    const base = hkdf(ikm, HKDF_SALT, HKDF_INFO).toString('hex');
    expect(hkdf(ikm, 'other-salt', HKDF_INFO).toString('hex') === base).toBeFalsy();
    expect(hkdf(ikm, HKDF_SALT, 'other-info').toString('hex') === base).toBeFalsy();
  });
});

describe('ecdh: key agreement', () => {
  it('lets both sides derive the same key without it crossing the wire', () => {
    const client = clientSide();
    const { serverPublicKey, aesKey } = performKeyExchange(client.publicKeyHex);

    expect(client.derive(serverPublicKey).toString('hex')).toBe(aesKey.toString('hex'));
  });

  it('returns an uncompressed P-256 point', () => {
    const client = clientSide();
    const { serverPublicKey } = performKeyExchange(client.publicKeyHex);
    expect(UNCOMPRESSED_P256_RE.test(serverPublicKey)).toBeTruthy();
  });

  it('derives a different key for every session', () => {
    // Ephemeral means ephemeral: one session's key must say nothing about
    // another's, or a single compromise reads all captured traffic.
    const a = performKeyExchange(clientSide().publicKeyHex).aesKey.toString('hex');
    const b = performKeyExchange(clientSide().publicKeyHex).aesKey.toString('hex');
    expect(a === b).toBeFalsy();
  });

  it('refuses a malformed public key', () => {
    for (const bad of ['', 'nonsense', '04' + 'ff'.repeat(10), 'ff'.repeat(65)]) {
      let threw = false;
      try {
        performKeyExchange(bad);
      } catch {
        threw = true;
      }
      expect(threw).toBeTruthy();
    }
  });

  it('refuses a well-formed point that is not on the curve', () => {
    // An invalid-curve point is how a private key gets recovered one bit at a
    // time. computeSecret must reject it rather than produce a usable secret.
    const offCurve = `04${'11'.repeat(64)}`;
    let threw = false;
    try {
      performKeyExchange(offCurve);
    } catch {
      threw = true;
    }
    expect(threw).toBeTruthy();
  });
});

describe('ecdh: AES-256-GCM', () => {
  const key = crypto.randomBytes(32);

  it('round-trips a payload', () => {
    const envelope = encrypt('the quick brown fox', key);
    expect(decrypt(envelope, key)).toBe('the quick brown fox');
  });

  it('round-trips JSON, including non-ASCII', () => {
    const value = { custId: 'UBI123', name: 'ಕನ್ನಡ', rows: [1, 2, 3], nested: { a: null } };
    expect(decryptJson(encryptJson(value, key), key)).toEqual(value);
  });

  it('uses a fresh IV every single time', () => {
    // Reusing an IV with the same key under GCM leaks the keystream and breaks
    // forgery resistance. This is the single worst mistake available here.
    const seen = new Set();
    for (let i = 0; i < 300; i += 1) seen.add(encrypt('same plaintext', key).iv);
    expect(seen.size).toBe(300);
  });

  it('produces a 12-byte IV and a 16-byte tag', () => {
    const envelope = encrypt('x', key);
    expect(envelope.iv.length).toBe(24); // 12 bytes as hex
    expect(envelope.tag.length).toBe(32); // 16 bytes as hex
  });

  it('throws when the ciphertext has been altered', () => {
    const envelope = encrypt('transfer 100', key);
    const flipped = { ...envelope, data: `${envelope.data.slice(0, -2)}00` };
    let threw = false;
    try {
      decrypt(flipped, key);
    } catch {
      threw = true;
    }
    expect(threw).toBeTruthy();
  });

  it('throws when the tag has been altered', () => {
    const envelope = encrypt('transfer 100', key);
    const forged = { ...envelope, tag: `${envelope.tag.slice(0, -2)}00` };
    let threw = false;
    try {
      decrypt(forged, key);
    } catch {
      threw = true;
    }
    expect(threw).toBeTruthy();
  });

  it('throws when decrypted with a different key', () => {
    const envelope = encrypt('secret', key);
    let threw = false;
    try {
      decrypt(envelope, crypto.randomBytes(32));
    } catch {
      threw = true;
    }
    expect(threw).toBeTruthy();
  });

  it('refuses a short IV or a short tag outright', () => {
    const envelope = encrypt('x', key);
    for (const bad of [
      { ...envelope, iv: '00' },
      { ...envelope, tag: '00' },
    ]) {
      let threw = false;
      try {
        decrypt(bad, key);
      } catch {
        threw = true;
      }
      expect(threw).toBeTruthy();
    }
  });

  it('knows an envelope from an ordinary body', () => {
    expect(isEnvelope(encrypt('x', key))).toBeTruthy();
    expect(isEnvelope({ kind: 'search', value: 'UBI1' })).toBeFalsy();
    expect(isEnvelope(null)).toBeFalsy();
    expect(isEnvelope('string')).toBeFalsy();
    expect(isEnvelope({ iv: 1, data: 2, tag: 3 })).toBeFalsy();
  });

  it('refuses to decrypt something that is not an envelope', () => {
    let threw = false;
    try {
      decrypt({ not: 'an envelope' }, key);
    } catch {
      threw = true;
    }
    expect(threw).toBeTruthy();
  });
});

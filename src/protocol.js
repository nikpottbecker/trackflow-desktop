'use strict';
// Wire-Protokoll zwischen der TRACKFLOW-iPhone-App und dem Desktop-Receiver
// (identisch zu Packages/TrackflowKit/.../ReceiverAPI.swift im App-Repo).
const crypto = require('crypto');

const DEFAULT_PORT = 47811;
const BONJOUR_TYPE = 'trackflow'; // _trackflow._tcp
const CHUNK_SIZE = 4 * 1024 * 1024;

const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s) => {
  let t = s.replace(/-/g, '+').replace(/_/g, '/');
  while (t.length % 4) t += '=';
  return Buffer.from(t, 'base64');
};

class PairingSecret {
  constructor(raw) {
    if (raw.length !== 32) throw new Error('Pairing-Schlüssel muss 32 Byte lang sein');
    this.raw = raw;
    this.key = Buffer.from(crypto.hkdfSync('sha256', raw, Buffer.alloc(0), Buffer.from('trackflow-receiver-v1'), 32));
  }
  static generate() { return new PairingSecret(crypto.randomBytes(32)); }
  static fromBase64URL(s) { return new PairingSecret(fromB64url(s)); }
  get base64URL() { return b64url(this.raw); }
  /** Kurzer Fingerabdruck, den beide Bildschirme zeigen (XXXX-XXXX-XXXX). */
  get fingerprint() {
    const h = crypto.createHash('sha256').update(this.raw).digest('hex').toUpperCase();
    return [h.slice(0, 4), h.slice(4, 8), h.slice(8, 12)].join('-');
  }
  /** ChaCha20-Poly1305, "combined" wie CryptoKit: nonce(12) | ciphertext | tag(16). */
  seal(plain, context) {
    const nonce = crypto.randomBytes(12);
    const c = crypto.createCipheriv('chacha20-poly1305', this.key, nonce, { authTagLength: 16 });
    c.setAAD(Buffer.from(context));
    const ct = Buffer.concat([c.update(plain), c.final()]);
    return Buffer.concat([nonce, ct, c.getAuthTag()]);
  }
  open(box, context) {
    if (box.length < 28) throw new Error('Nachricht zu kurz');
    const d = crypto.createDecipheriv('chacha20-poly1305', this.key, box.subarray(0, 12), { authTagLength: 16 });
    d.setAAD(Buffer.from(context));
    d.setAuthTag(box.subarray(box.length - 16));
    return Buffer.concat([d.update(box.subarray(12, box.length - 16)), d.final()]);
  }
}

function pairingURL({ host, port, name, id, secret }) {
  const q = new URLSearchParams({ host, port: String(port), name, id, key: secret.base64URL });
  return `trackflow://pair?${q.toString()}`;
}

module.exports = { DEFAULT_PORT, BONJOUR_TYPE, CHUNK_SIZE, PairingSecret, pairingURL, b64url };

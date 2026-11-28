'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), http = require('http');
const { PairingSecret } = require('../src/protocol');
const { ReceiverServer } = require('../src/server');

// Von CryptoKit (Swift, iPhone-App) erzeugt: Schlüssel 00..1F, Nonce 07*12, AAD "POST /v1/ping"
const SWIFT_SEALED = 'BwcHBwcHBwcHBwcHqMdKXEiKNLmwOOycGWmJJR3YPDKTpAe3pEys4RYYAw==';

test('Interop: Node öffnet eine von Swift/CryptoKit versiegelte Nachricht', () => {
  const secret = new PairingSecret(Buffer.from([...Array(32).keys()]));
  const plain = secret.open(Buffer.from(SWIFT_SEALED, 'base64'), 'POST /v1/ping');
  assert.strictEqual(plain.toString(), 'hallo trackflow');
  assert.throws(() => secret.open(Buffer.from(SWIFT_SEALED, 'base64'), 'POST /v1/other'));
});

function request(port, secret, method, p, bodyObj) {
  const raw = bodyObj === undefined ? Buffer.alloc(0) : (Buffer.isBuffer(bodyObj) ? bodyObj : Buffer.from(JSON.stringify(bodyObj)));
  const body = raw.length ? secret.seal(raw, `${method} ${p}`) : raw;
  return new Promise((resolve, reject) => {
    const r = http.request({ port, host: '127.0.0.1', method, path: p, headers: { 'Content-Length': body.length } }, (res) => {
      const ch = []; res.on('data', (d) => ch.push(d));
      res.on('end', () => {
        const b = Buffer.concat(ch);
        resolve({ status: res.statusCode, json: res.statusCode === 200 || res.statusCode === 400 || res.statusCode === 404 ? JSON.parse(secret.open(b, `RESP ${p}`)) : null });
      });
    });
    r.on('error', reject); r.end(body);
  });
}

test('Chunk-Upload Ende zu Ende, Prüfsumme, kein Überschreiben, falscher Schlüssel', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tfdesk-'));
  const secret = PairingSecret.generate();
  const events = [];
  const srv = new ReceiverServer({ info: { id: 'T', name: 'Test', version: 1 }, secret, root, onEvent: (e) => events.push(e) });
  const port = await srv.start(0, { advertise: false });
  try {
    const data = crypto.randomBytes(5 * 1024 * 1024 + 123);
    const sha = crypto.createHash('sha256').update(data).digest('hex');
    const CH = 4 * 1024 * 1024;
    for (const expectedName of ['bild.jpg', 'bild (2).jpg']) {
      const c = await request(port, secret, 'POST', '/v1/uploads', { directory: 'Event/Rennen 1', name: 'bild.jpg', size: data.length, sha256: sha, chunkSize: CH });
      assert.strictEqual(c.status, 200);
      const id = c.json.uploadID;
      for (let i = 0; i * CH < data.length; i++) {
        const r = await request(port, secret, 'PUT', `/v1/uploads/${id}/chunks/${i}`, data.subarray(i * CH, (i + 1) * CH));
        assert.strictEqual(r.status, 200);
      }
      const done = await request(port, secret, 'POST', `/v1/uploads/${id}/complete`, {});
      assert.strictEqual(done.status, 200);
      assert.strictEqual(done.json.storedPath, `Event/Rennen 1/${expectedName}`);
      assert.ok(fs.readFileSync(path.join(root, done.json.storedPath)).equals(data));
    }
    const wrong = await request(port, PairingSecret.generate(), 'POST', '/v1/ping', {}).catch(() => ({ status: 401 }));
    assert.strictEqual(wrong.status, 401);
  } finally { srv.stop(); fs.rmSync(root, { recursive: true, force: true }); }
});

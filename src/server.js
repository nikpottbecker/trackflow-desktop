'use strict';
const http = require('http');
const { PairingSecret, DEFAULT_PORT, BONJOUR_TYPE } = require('./protocol');
const { ReceiverStore, BadRequest, NotFound } = require('./store');
const MAX_BODY = 4 * 1024 * 1024 + 4096;

class ReceiverServer {
  /** @param {{info:{id:string,name:string,version:number}, secret:PairingSecret, root:string, onEvent?:Function}} o */
  constructor({ info, secret, root, onEvent = () => {} }) {
    this.info = info; this.secret = secret; this.onEvent = onEvent;
    this.store = new ReceiverStore(root);
    this.server = http.createServer((req, res) => this.handle(req, res));
    this.server.keepAliveTimeout = 60000;
  }

  start(port = DEFAULT_PORT, { advertise = true } = {}) {
    return new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(port, '0.0.0.0', () => {
        const actual = this.server.address().port;
        if (advertise) {
          try {
            const { Bonjour } = require('bonjour-service');
            this.bonjour = new Bonjour();
            this.bonjour.publish({ name: this.info.name, type: BONJOUR_TYPE, port: actual });
          } catch (e) { this.onEvent({ type: 'failed', message: `Bonjour nicht verfügbar: ${e.message}` }); }
        }
        this.onEvent({ type: 'started', port: actual });
        resolve(actual);
      });
    });
  }

  stop() { try { this.bonjour?.unpublishAll(); this.bonjour?.destroy(); } catch {} this.server.close(); }

  handle(req, res) {
    const chunks = []; let size = 0; let tooLarge = false;
    req.on('data', (d) => { size += d.length; if (size > MAX_BODY) { tooLarge = true; req.destroy(); } else chunks.push(d); });
    req.on('end', () => { if (!tooLarge) this.respond(req, res, Buffer.concat(chunks)); });
  }

  raw(res, status, body, json = false) {
    res.writeHead(status, { 'Content-Length': body.length, 'Content-Type': json ? 'application/json' : 'application/octet-stream', Connection: 'keep-alive' });
    res.end(body);
  }
  sealed(res, status, pathOnly, value) { this.raw(res, status, this.secret.seal(Buffer.from(JSON.stringify(value)), `RESP ${pathOnly}`)); }

  respond(req, res, body) {
    const pathOnly = req.url.split('?')[0];
    if (req.method === 'GET' && pathOnly === '/v1/info') return this.raw(res, 200, Buffer.from(JSON.stringify(this.info)), true);
    let plain;
    try { plain = body.length ? this.secret.open(body, `${req.method} ${pathOnly}`) : Buffer.alloc(0); }
    catch { this.onEvent({ type: 'rejected', message: 'Anfrage mit falschem Schlüssel abgelehnt' }); return this.raw(res, 401, Buffer.from('unauthorized')); }
    const parts = pathOnly.split('/').filter(Boolean); // v1, uploads, id, chunks, n
    try {
      if (req.method === 'POST' && pathOnly === '/v1/ping') return this.sealed(res, 200, pathOnly, this.info);
      if (req.method === 'POST' && pathOnly === '/v1/uploads') {
        const create = JSON.parse(plain.toString('utf8'));
        const status = this.store.create(create);
        this.onEvent({ type: 'uploadStarted', name: create.name, size: create.size });
        return this.sealed(res, 200, pathOnly, status);
      }
      if (req.method === 'PUT' && parts.length === 5 && parts[1] === 'uploads' && parts[3] === 'chunks') {
        const index = Number(parts[4]);
        const r = this.store.putChunk(parts[2], index, plain);
        this.onEvent({ type: 'chunk', name: r.name, received: r.received, of: r.total });
        return this.sealed(res, 200, pathOnly, { received: index });
      }
      if (req.method === 'POST' && parts.length === 4 && parts[1] === 'uploads' && parts[3] === 'complete') {
        const done = this.store.complete(parts[2]);
        this.onEvent({ type: 'completed', path: done.storedPath, size: done.size });
        return this.sealed(res, 200, pathOnly, done);
      }
      return this.sealed(res, 404, pathOnly, { error: 'Unbekannter Endpunkt' });
    } catch (e) {
      if (e instanceof NotFound) return this.sealed(res, 404, pathOnly, { error: 'Upload unbekannt' });
      if (e instanceof BadRequest) { this.onEvent({ type: 'failed', message: e.message }); return this.sealed(res, 400, pathOnly, { error: e.message }); }
      this.onEvent({ type: 'failed', message: e.message });
      return this.sealed(res, 500, pathOnly, { error: e.message });
    }
  }
}

module.exports = { ReceiverServer };

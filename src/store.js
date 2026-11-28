'use strict';
// Speicherseite des Receivers: fortsetzbare Uploads in einem Staging-Ordner, geprüftes Zusammensetzen
// (Größe + SHA-256), niemals vorhandene Dateien überschreiben.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class BadRequest extends Error {}
class NotFound extends Error {}

const sanitize = (s) => String(s).replace(/[\\:*?"<>|\0]/g, '_').replace(/^[.\s]+|[.\s]+$/g, '');
const segments = (p) => String(p).split('/').filter((x) => x && x !== '.' && x !== '..').map(sanitize).filter(Boolean);

class ReceiverStore {
  constructor(root) {
    this.root = root;
    this.staging = path.join(root, '.trackflow-incoming');
    this.metas = new Map();
  }
  static uploadID(c) {
    return crypto.createHash('sha256').update(`${c.directory}|${c.name}|${c.sha256}|${c.size}`).digest('hex').slice(0, 32);
  }
  dir(id) { return path.join(this.staging, id); }
  loadMeta(id) {
    if (this.metas.has(id)) return this.metas.get(id);
    try {
      const m = JSON.parse(fs.readFileSync(path.join(this.dir(id), 'meta.json'), 'utf8'));
      m.received = new Set(m.received);
      this.metas.set(id, m);
      return m;
    } catch { return null; }
  }
  saveMeta(id, m) {
    this.metas.set(id, m);
    fs.writeFileSync(path.join(this.dir(id), 'meta.json'), JSON.stringify({ create: m.create, received: [...m.received] }));
  }
  chunkCount(c) { return c.size === 0 ? 0 : Math.ceil(c.size / c.chunkSize); }

  create(c) {
    if (!(c.chunkSize > 0) || c.chunkSize > 4 * 1024 * 1024 || !(c.size >= 0)) throw new BadRequest('Ungültige Upload-Parameter');
    if (!sanitize(c.name)) throw new BadRequest('Dateiname fehlt');
    const id = ReceiverStore.uploadID(c);
    const existing = this.loadMeta(id);
    if (existing) return { uploadID: id, receivedChunks: [...existing.received].sort((a, b) => a - b) };
    fs.mkdirSync(this.dir(id), { recursive: true });
    this.saveMeta(id, { create: c, received: new Set() });
    return { uploadID: id, receivedChunks: [] };
  }

  putChunk(id, index, data) {
    const m = this.loadMeta(id);
    if (!m) throw new NotFound();
    const c = m.create;
    if (!Number.isInteger(index) || index < 0 || index >= this.chunkCount(c)) throw new BadRequest('Chunk-Index');
    const expected = Math.min(c.chunkSize, c.size - index * c.chunkSize);
    if (data.length !== expected) throw new BadRequest(`Chunk-Größe ${data.length} statt ${expected}`);
    fs.writeFileSync(path.join(this.dir(id), `${index}.part`), data);
    m.received.add(index);
    this.saveMeta(id, m);
    return { name: c.name, received: m.received.size, total: this.chunkCount(c) };
  }

  complete(id) {
    const m = this.loadMeta(id);
    if (!m) throw new NotFound();
    const c = m.create;
    const n = this.chunkCount(c);
    if (m.received.size !== n) throw new BadRequest(`Es fehlen ${n - m.received.size} Teile`);
    const assembled = path.join(this.dir(id), 'assembled');
    fs.writeFileSync(assembled, Buffer.alloc(0));
    const hash = crypto.createHash('sha256');
    let size = 0;
    for (let i = 0; i < n; i++) {
      const part = fs.readFileSync(path.join(this.dir(id), `${i}.part`));
      fs.appendFileSync(assembled, part); hash.update(part); size += part.length;
    }
    const sha = hash.digest('hex');
    if (size !== c.size || sha !== String(c.sha256).toLowerCase()) {
      fs.rmSync(this.dir(id), { recursive: true, force: true }); this.metas.delete(id);
      throw new BadRequest('Prüfsumme/Größe stimmt nicht – bitte erneut senden');
    }
    const folder = path.join(this.root, ...segments(c.directory));
    fs.mkdirSync(folder, { recursive: true });
    const target = ReceiverStore.uniquePath(folder, sanitize(c.name));
    fs.renameSync(assembled, target);
    fs.rmSync(this.dir(id), { recursive: true, force: true });
    this.metas.delete(id);
    return { size, sha256: sha, storedPath: path.relative(this.root, target).split(path.sep).join('/') };
  }

  /** `foto.jpg` -> `foto (2).jpg`, falls vergeben. */
  static uniquePath(folder, name) {
    let candidate = path.join(folder, name);
    const ext = path.extname(name), base = path.basename(name, ext);
    for (let n = 2; fs.existsSync(candidate); n++) candidate = path.join(folder, `${base} (${n})${ext}`);
    return candidate;
  }
}

module.exports = { ReceiverStore, BadRequest, NotFound };

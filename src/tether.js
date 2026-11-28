'use strict';
// Sony-Tether (PC-Fernbedienung): Beobachtet den Ordner, in den Sonys "Imaging Edge Desktop – Remote"
// (oder ein eigener Sony-Camera-Remote-SDK-Helfer, siehe docs/SONY-SDK.md) die Aufnahmen schreibt,
// und kopiert neue Fotos in den Receiver-Ordner des aktiven Events.
const fs = require('fs');
const path = require('path');
const { ReceiverStore } = require('./store');

const PHOTO_EXT = new Set(['.jpg', '.jpeg', '.hif', '.heic', '.arw', '.dng', '.png', '.tif', '.tiff']);

class TetherWatcher {
  constructor({ watchDir, targetDir, onEvent = () => {} }) {
    this.watchDir = watchDir; this.targetDir = targetDir; this.onEvent = onEvent;
    this.seen = new Set(); this.pending = new Map();
  }
  start() {
    fs.mkdirSync(this.watchDir, { recursive: true });
    for (const f of fs.readdirSync(this.watchDir)) this.seen.add(f); // vorhandene Dateien nicht anfassen
    this.watcher = fs.watch(this.watchDir, (_evt, name) => name && this.check(name));
    this.timer = setInterval(() => { for (const f of fs.readdirSync(this.watchDir)) this.check(f); }, 2000); // fs.watch ist unzuverlässig
    this.onEvent({ type: 'tetherStarted', dir: this.watchDir });
  }
  stop() { this.watcher?.close(); clearInterval(this.timer); }

  check(name) {
    if (this.seen.has(name) || !PHOTO_EXT.has(path.extname(name).toLowerCase())) return;
    const full = path.join(this.watchDir, name);
    let st; try { st = fs.statSync(full); } catch { return; }
    // Fertig geschrieben = Größe ändert sich zwei Prüfungen lang nicht mehr.
    const prev = this.pending.get(name);
    if (!prev || prev !== st.size) { this.pending.set(name, st.size); return; }
    this.pending.delete(name); this.seen.add(name);
    try {
      fs.mkdirSync(this.targetDir, { recursive: true });
      const target = ReceiverStore.uniquePath(this.targetDir, name);
      fs.copyFileSync(full, target); // Original bleibt im Tether-Ordner liegen
      this.onEvent({ type: 'tetherPhoto', name, path: target, size: st.size });
    } catch (e) { this.onEvent({ type: 'failed', message: `${name}: ${e.message}` }); }
  }
}

module.exports = { TetherWatcher };

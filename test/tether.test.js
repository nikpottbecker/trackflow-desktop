'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { TetherWatcher } = require('../src/tether');

test('Tether kopiert neue, fertig geschriebene Fotos und ignoriert alte/fremde Dateien', async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'tether-'));
  const watch = path.join(base, 'w'), target = path.join(base, 't');
  fs.mkdirSync(watch); fs.writeFileSync(path.join(watch, 'alt.jpg'), 'alt');
  const got = [];
  const w = new TetherWatcher({ watchDir: watch, targetDir: target, onEvent: (e) => e.type === 'tetherPhoto' && got.push(e) });
  w.start();
  try {
    fs.writeFileSync(path.join(watch, 'DSC00001.JPG'), Buffer.alloc(1000, 1));
    fs.writeFileSync(path.join(watch, 'notiz.txt'), 'x');
    const end = Date.now() + 8000;
    while (!got.length && Date.now() < end) await new Promise((r) => setTimeout(r, 200));
    assert.strictEqual(got.length, 1);
    assert.strictEqual(got[0].name, 'DSC00001.JPG');
    assert.strictEqual(fs.readdirSync(target).join(), 'DSC00001.JPG');
  } finally { w.stop(); fs.rmSync(base, { recursive: true, force: true }); }
});

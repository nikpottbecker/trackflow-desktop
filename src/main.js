'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');
const crypto = require('crypto');
const QRCode = require('qrcode');
const { PairingSecret, pairingURL, DEFAULT_PORT } = require('./protocol');
const { ReceiverServer } = require('./server');
const { TetherWatcher } = require('./tether');

let win, server, tether, state;

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadSettings() {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch {}
  if (!s.secret) s.secret = PairingSecret.generate().base64URL;
  if (!s.id) s.id = crypto.randomUUID();
  if (!s.root) s.root = path.join(app.getPath('pictures'), 'TRACKFLOW');
  if (!s.tetherDir) s.tetherDir = path.join(app.getPath('pictures'), 'TRACKFLOW-Tether');
  if (!s.tetherEvent) s.tetherEvent = 'Tether';
  saveSettings(s);
  return s;
}
const saveSettings = (s) => { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 2)); };

function lanAddresses() {
  return Object.values(os.networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map((a) => a.address);
}

function send(type, payload = {}) { win?.webContents.send('event', { type, ...payload }); }

async function startReceiver() {
  const secret = PairingSecret.fromBase64URL(state.secret);
  const name = `${os.hostname()} (TRACKFLOW Desktop)`;
  server = new ReceiverServer({ info: { id: state.id, name, version: 1 }, secret, root: state.root, onEvent: (e) => send('receiver', e) });
  let port;
  try { port = await server.start(DEFAULT_PORT); } catch (e) { send('receiver', { type: 'failed', message: `Port ${DEFAULT_PORT} nicht frei: ${e.message}` }); return null; }
  return { port, name, secret };
}

async function snapshot() {
  const secret = PairingSecret.fromBase64URL(state.secret);
  const host = lanAddresses()[0] || '127.0.0.1';
  const name = `${os.hostname()} (TRACKFLOW Desktop)`;
  const url = pairingURL({ host, port: DEFAULT_PORT, name, id: state.id, secret });
  return { url, qr: await QRCode.toDataURL(url, { margin: 1, width: 280 }), fingerprint: secret.fingerprint, addresses: lanAddresses(), port: DEFAULT_PORT, settings: { root: state.root, tetherDir: state.tetherDir, tetherEvent: state.tetherEvent } };
}

function restartTether() {
  tether?.stop();
  tether = new TetherWatcher({ watchDir: state.tetherDir, targetDir: path.join(state.root, state.tetherEvent), onEvent: (e) => send('tether', e) });
  tether.start();
}

app.whenReady().then(async () => {
  state = loadSettings();
  win = new BrowserWindow({ width: 920, height: 720, title: 'TRACKFLOW Desktop', webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true } });
  win.setMenuBarVisibility(false);
  await win.loadFile(path.join(__dirname, 'index.html'));
  await startReceiver();
  restartTether();
  send('snapshot', await snapshot());
});

ipcMain.handle('snapshot', snapshot);
ipcMain.handle('choose', async (_e, key) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled) return null;
  state[key] = r.filePaths[0]; saveSettings(state);
  if (key === 'root') { server?.stop(); await startReceiver(); }
  restartTether();
  return snapshot();
});
ipcMain.handle('setEvent', (_e, name) => { state.tetherEvent = String(name || 'Tether').replace(/[\\/:*?"<>|]/g, '_'); saveSettings(state); restartTether(); return snapshot(); });
ipcMain.handle('open', (_e, which) => shell.openPath(which === 'tether' ? state.tetherDir : state.root));
ipcMain.handle('resetPairing', async () => { state.secret = PairingSecret.generate().base64URL; saveSettings(state); server?.stop(); await startReceiver(); return snapshot(); });
app.on('window-all-closed', () => { server?.stop(); tether?.stop(); app.quit(); });

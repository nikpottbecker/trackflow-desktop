'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tf', {
  snapshot: () => ipcRenderer.invoke('snapshot'),
  choose: (k) => ipcRenderer.invoke('choose', k),
  setEvent: (n) => ipcRenderer.invoke('setEvent', n),
  open: (w) => ipcRenderer.invoke('open', w),
  resetPairing: () => ipcRenderer.invoke('resetPairing'),
  onEvent: (cb) => ipcRenderer.on('event', (_e, ev) => cb(ev)),
});

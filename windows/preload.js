// Det enda spelet får be programmet om
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('nattApp', {
  quit: () => ipcRenderer.send('quit'),
  setFull: v => ipcRenderer.send('full', !!v),
  onFull: f => ipcRenderer.on('full', (e, v) => f(v)),
  vr: () => ipcRenderer.invoke('vr'),
});

/**
 * preload.js — Secure IPC bridge.
 */
const { contextBridge, ipcRenderer } = require('electron');

let homeDir = 'C:/Users/sheil', desktopDir = 'C:/Users/sheil/Desktop',
    docsDir = 'C:/Users/sheil/Documents', username = 'sheil';
try {
  const os = require('os'), p = require('path');
  homeDir    = os.homedir().replace(/\\/g, '/');
  desktopDir = p.join(os.homedir(), 'Desktop').replace(/\\/g, '/');
  docsDir    = p.join(os.homedir(), 'Documents').replace(/\\/g, '/');
  try { username = os.userInfo().username; } catch (_) {}
} catch (_) {}

contextBridge.exposeInMainWorld('electron', {
  isElectron: true,
  env: { homeDir, desktopDir, docsDir, username },

  // Window controls
  minimize:  ()     => ipcRenderer.send('win-minimize'),
  close:     ()     => ipcRenderer.send('win-close'),
  toggleTop: (flag) => ipcRenderer.send('win-toggle-top', flag),
  compact:   (flag) => ipcRenderer.send('win-compact', flag),

  // System operations
  sys: {
    getEnv:         ()       => ipcRenderer.invoke('sys-env'),
    mkdir:          (p)      => ipcRenderer.invoke('sys-mkdir',          p),
    writeFile:      (p, c)   => ipcRenderer.invoke('sys-write-file',     p, c),
    readFile:       (p)      => ipcRenderer.invoke('sys-read-file',      p),
    listDir:        (p)      => ipcRenderer.invoke('sys-list-dir',       p),
    delete:         (p)      => ipcRenderer.invoke('sys-delete',         p),
    openPath:       (p)      => ipcRenderer.invoke('sys-open-path',      p),
    openUrl:        (u)      => ipcRenderer.invoke('sys-open-url',       u),
    openApp:        (name)   => ipcRenderer.invoke('sys-open-app',       name),
    clipboardRead:  ()       => ipcRenderer.invoke('sys-clipboard-read'),
    clipboardWrite: (txt)    => ipcRenderer.invoke('sys-clipboard-write', txt),
    saveText:       (p, c)   => ipcRenderer.invoke('sys-save-text',      p, c),
    exec:           (cmd)    => ipcRenderer.invoke('sys-exec',            cmd),
  },
});

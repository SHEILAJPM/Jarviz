/**
 * electron.js — Main process for JARVIZ
 * Features: frameless window · global shortcut · clipboard · open apps · compact mode
 */
const { app, BrowserWindow, ipcMain, screen, shell, session, globalShortcut, clipboard } = require('electron');
const path = require('path');
const fs   = require('fs');
const os   = require('os');
const { exec } = require('child_process');

let win;
let isCompact = false;

const NORMAL_SIZE  = { w: 1080, h: 700 };
const COMPACT_SIZE = { w: 420,  h: 58  };

function createWindow() {
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;

  win = new BrowserWindow({
    width:  NORMAL_SIZE.w,
    height: NORMAL_SIZE.h,
    x: Math.round((sw - NORMAL_SIZE.w) / 2),
    y: Math.round((sh - NORMAL_SIZE.h) / 2),
    frame:       false,
    transparent: true,
    alwaysOnTop: true,
    resizable:   true,
    minWidth:    400,
    minHeight:   56,
    hasShadow:   true,
    webPreferences: {
      preload:          path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration:  false,
      webSecurity:      false,
    },
  });

  const startUrl =
    process.env.ELECTRON_START_URL ||
    `file://${path.join(__dirname, '../build/index.html')}`;

  win.loadURL(startUrl);
  win.on('closed', () => { win = null; });
}

// ── App lifecycle ─────────────────────────────────────────────────────────
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => {
    cb(permission === 'media');
  });

  createWindow();

  // Ctrl+Shift+Space → mostrar/ocultar ventana
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    if (!win) return;
    if (win.isVisible()) { win.hide(); }
    else                 { win.show(); win.focus(); }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());

// ── Window controls ───────────────────────────────────────────────────────
ipcMain.on('win-minimize',   () => win?.minimize());
ipcMain.on('win-close',      () => { win?.close(); win = null; });
ipcMain.on('win-toggle-top', (_, flag) => win?.setAlwaysOnTop(flag));

ipcMain.on('win-compact', (_, compact) => {
  if (!win) return;
  isCompact = compact;
  if (compact) {
    const { width: sw } = screen.getPrimaryDisplay().workAreaSize;
    win.setResizable(false);
    win.setSize(COMPACT_SIZE.w, COMPACT_SIZE.h);
    win.setPosition(Math.round((sw - COMPACT_SIZE.w) / 2), 8);
  } else {
    const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
    win.setSize(NORMAL_SIZE.w, NORMAL_SIZE.h);
    win.setPosition(Math.round((sw - NORMAL_SIZE.w) / 2), Math.round((sh - NORMAL_SIZE.h) / 2));
    win.setResizable(true);
  }
});

// ── System operations ─────────────────────────────────────────────────────
ipcMain.handle('sys-env', async () => ({
  homeDir:    os.homedir(),
  desktopDir: path.join(os.homedir(), 'Desktop'),
  docsDir:    path.join(os.homedir(), 'Documents'),
  username:   (() => { try { return os.userInfo().username; } catch { return os.homedir().split(path.sep).pop(); } })(),
  platform:   process.platform,
}));

ipcMain.handle('sys-mkdir', async (_, p) => {
  try { fs.mkdirSync(p, { recursive: true }); return { ok: true, path: p }; }
  catch (e) { return { ok: false, message: e.message }; }
});

ipcMain.handle('sys-write-file', async (_, p, content) => {
  try {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content ?? '', 'utf8');
    return { ok: true, path: p };
  } catch (e) { return { ok: false, message: e.message }; }
});

ipcMain.handle('sys-read-file', async (_, p) => {
  try { return { ok: true, content: fs.readFileSync(p, 'utf8') }; }
  catch (e) { return { ok: false, message: e.message }; }
});

ipcMain.handle('sys-list-dir', async (_, p) => {
  try {
    const items = fs.readdirSync(p, { withFileTypes: true });
    return { ok: true, items: items.map(i => ({ name: i.name, isDir: i.isDirectory() })) };
  } catch (e) { return { ok: false, message: e.message }; }
});

ipcMain.handle('sys-delete', async (_, p) => {
  try { fs.rmSync(p, { recursive: true, force: true }); return { ok: true }; }
  catch (e) { return { ok: false, message: e.message }; }
});

ipcMain.handle('sys-open-path', async (_, p) => {
  try { const err = await shell.openPath(p); return err ? { ok: false, message: err } : { ok: true }; }
  catch (e) { return { ok: false, message: e.message }; }
});

ipcMain.handle('sys-open-url', async (_, url) => {
  try { await shell.openExternal(url); return { ok: true }; }
  catch (e) { return { ok: false, message: e.message }; }
});

// Abrir aplicación por nombre (ej: notepad, chrome, spotify)
ipcMain.handle('sys-open-app', async (_, appName) => {
  return new Promise(resolve => {
    // En Windows: start "" "nombre" abre apps registradas
    exec(`start "" "${appName}"`, { shell: true, windowsHide: false }, (err) => {
      if (!err) { resolve({ ok: true }); return; }
      // Fallback: ejecutar directamente
      exec(appName, { shell: true, windowsHide: false }, (err2) => {
        if (err2) resolve({ ok: false, message: `No se encontró: ${appName}` });
        else      resolve({ ok: true });
      });
    });
  });
});

// Portapapeles
ipcMain.handle('sys-clipboard-read',  ()       => ({ ok: true, text: clipboard.readText() }));
ipcMain.handle('sys-clipboard-write', (_, txt) => { clipboard.writeText(txt); return { ok: true }; });

// Guardar archivo de texto (para exportar chat)
ipcMain.handle('sys-save-text', async (_, filePath, content) => {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
    return { ok: true, path: filePath };
  } catch (e) { return { ok: false, message: e.message }; }
});

// Ejecutar comando PowerShell/cmd
ipcMain.handle('sys-exec', async (_, command) => {
  return new Promise(resolve => {
    exec(command, { cwd: os.homedir(), shell: true, timeout: 30000, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) resolve({ ok: false, message: error.message, stderr });
        else       resolve({ ok: true, stdout: stdout.trim(), stderr: stderr.trim() });
      }
    );
  });
});

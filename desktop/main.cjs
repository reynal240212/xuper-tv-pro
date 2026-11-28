'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');

protocol.registerSchemesAsPrivileged([{ scheme: 'xuper', privileges: {
  standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true
} }]);

const info = require('../package.json');
const { createService } = require('./service.cjs');
let windowRef;
let service;
let quitting = false;
let fullscreenRequested = false;
function toggleFullscreen() {
  if (!windowRef) return;
  fullscreenRequested = !fullscreenRequested;
  windowRef.setFullScreen(fullscreenRequested);
}

/* Portable mode: when a "data" folder sits next to "Xuper Desktop.exe", the
   profile (favourites, history, preferences) lives there, so the whole folder
   can be copied to another PC or a USB stick. Otherwise %APPDATA% is used. */
const legacyUserData = path.join(app.getPath('appData'), 'XuperDesktop');
/* Single-file portable exe (electron-builder): it unpacks to a temporary
   folder on every start and reports where the real .exe is. Keep the profile
   next to that .exe so it travels with it. */
const singleExeDir = process.env.PORTABLE_EXECUTABLE_DIR;
const portableData = singleExeDir
  ? path.join(singleExeDir, 'Xuper Desktop - datos')
  : path.join(path.dirname(process.execPath), 'data');
if (singleExeDir) { try { fs.mkdirSync(portableData, { recursive: true }); } catch { /* read-only media */ } }
const isPortable = fs.existsSync(portableData) && fs.statSync(portableData).isDirectory();
if (isPortable) {
  /* First portable start: bring the existing profile along, without caches. */
  try {
    const fresh = !fs.existsSync(path.join(portableData, 'Local Storage'));
    if (fresh && fs.existsSync(legacyUserData)) {
      const skip = new Set(['Cache', 'Code Cache', 'GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'Crashpad', 'blob_storage', 'Shared Dictionary']);
      fs.cpSync(legacyUserData, portableData, {
        recursive: true,
        filter: (src) => !skip.has(path.basename(src)) && !/^Singleton/.test(path.basename(src)) && path.basename(src) !== 'lockfile'
      });
    }
  } catch { /* the profile starts empty if it cannot be copied */ }
}
app.setPath('userData', isPortable ? portableData : legacyUserData);

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setName('Xuper Desktop');
  if (process.platform === 'win32') app.setAppUserModelId('Xuper.Desktop');
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
  app.on('second-instance', () => {
    if (windowRef) { if (windowRef.isMinimized()) windowRef.restore(); windowRef.focus(); }
  });
  app.whenReady().then(start).catch((error) => {
    dialog.showErrorBox('No se pudo abrir Xuper Desktop', error.message);
    app.quit();
  });
}

async function start() {
  process.env.XUPER_FFMPEG_PATH = process.platform === 'win32'
    ? path.join(app.getAppPath(), 'bin', 'ffmpeg.exe')
    : (process.env.XUPER_FFMPEG_PATH || '/usr/bin/ffmpeg');
  process.env.XUPER_DESKTOP_TRANSCODE = '1';

  const root = path.resolve(app.getAppPath(), 'ui');
  protocol.handle('xuper', (request) => {
    const url = new URL(request.url);
    if (url.hostname !== 'app') return new Response('Not found', { status: 404 });
    let file;
    try { file = path.resolve(root, '.' + decodeURIComponent(url.pathname || '/index.html')); }
    catch { return new Response('Bad path', { status: 400 }); }
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      return new Response('Not found', { status: 404 });
    }
    return net.fetch(pathToFileURL(file).href);
  });

  service = createService();
  const trusted = (event) => event.sender === windowRef?.webContents &&
    event.senderFrame?.url?.startsWith('xuper://app/');

  ipcMain.handle('desktop:service', (event, method, parameters) => {
    if (!trusted(event) || typeof method !== 'string' || !service.methods.includes(method)) {
      return { returnValue: false, errorText: 'Operación no permitida' };
    }
    if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters) ||
        JSON.stringify(parameters).length > 65536) parameters = {};
    return service.call(method, parameters);
  });
  ipcMain.handle('desktop:fullscreen', (event) => {
    if (trusted(event)) toggleFullscreen();
  });
  ipcMain.handle('desktop:info', (event) => trusted(event) ? {
    version: info.version, platform: process.platform, arch: process.arch,
    independent: true, upstream: info.upstream.commit
  } : null);

  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => callback(permission === 'fullscreen'));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => permission === 'fullscreen');

  windowRef = new BrowserWindow({
    title: 'Xuper Desktop', width: 1360, height: 840, minWidth: 960, minHeight: 600,
    backgroundColor: '#08090e', show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, sandbox: true, nodeIntegration: false,
      // Keep the decoder and playback timers active while the user minimizes
      // the window or switches to another app. Closing still shuts media down.
      backgroundThrottling: false,
      webSecurity: true, allowRunningInsecureContent: false
    }
  });
  windowRef.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  windowRef.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('xuper://app/')) event.preventDefault();
  });
  windowRef.once('ready-to-show', () => windowRef.show());
  windowRef.on('closed', () => { windowRef = null; app.quit(); });

  const action = (name) => windowRef?.webContents.send('desktop:action', name);
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Xuper Desktop', submenu: [
      { label: 'Inicio', accelerator: 'CmdOrCtrl+H', click: () => action('home') },
      { label: 'Buscar', accelerator: 'CmdOrCtrl+F', click: () => action('search') },
      { label: 'Historial', accelerator: 'CmdOrCtrl+J', click: () => action('history') },
      { label: 'Ajustes', click: () => action('settings') },
      { type: 'separator' }, { label: 'Salir', accelerator: 'Alt+F4', role: 'quit' }
    ] },
    { label: 'Editar', submenu: [
      { role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' },
      { type: 'separator' }, { role: 'cut', label: 'Cortar' },
      { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' },
      { role: 'selectAll', label: 'Seleccionar todo' }
    ] },
    { label: 'Ver', submenu: [
      { label: 'Pantalla completa', accelerator: 'F11', click: toggleFullscreen },
      // The floating window needs a user gesture; run it as one.
      { label: 'Ventana flotante', accelerator: 'CmdOrCtrl+P', click: () => {
        windowRef?.webContents.executeJavaScript('window.__xuper && window.__xuper.show("pip")', true).catch(() => {});
      } },
      { label: 'Volver', accelerator: 'Alt+Left', click: () => action('back') },
      { label: 'Recargar', accelerator: 'CmdOrCtrl+R', click: () => windowRef.reload() }
    ] },
    { label: 'Ayuda', submenu: [{ label: 'Acerca de esta versión', click: () => dialog.showMessageBox(windowRef, {
      type: 'info', title: 'Xuper Desktop', message: 'Xuper Desktop ' + info.version,
      detail: 'Adaptación independiente para Windows 11 x64 basada en el proyecto público de cristianco7.\n\nMODIFICADO POR MAUTINO-PERU\n\nNo es una conversión de la APK 6.8.1. Cuenta y compras del servicio original no están implementadas. La disponibilidad del catálogo depende del servicio remoto.\n\nTeclado: flechas y Enter; Esc para volver; F11 para pantalla completa; Ctrl+P para la ventana flotante; Ctrl+J para el historial.'
    }) }] }
  ]));

  try {
    await windowRef.loadURL('xuper://app/index.html?screen=home');
  } catch (error) {
    // A user reload can replace the first navigation before its load completes.
    if (error.code !== 'ERR_ABORTED' && error.errno !== -3) throw error;
  }
}

app.on('before-quit', () => {
  if (quitting) return;
  quitting = true;
  try { service?.close(); } catch { /* shutdown continues */ }
});
app.on('window-all-closed', () => app.quit());

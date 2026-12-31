// Windowsprogrammet: visar spelet i ett eget fönster, helt utan internet.
const { app, BrowserWindow, Menu, protocol, ipcMain, session, shell } = require('electron');
const path = require('path'), http = require('http'), { readFile } = require('fs/promises');

const GAME = path.join(__dirname, 'game');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'";

// Läser bara filer inuti spelmappen
async function load(url) {
  let name; try { name = decodeURIComponent(new URL(url, 'http://x').pathname); } catch { return null; }
  const file = path.join(GAME, name === '/' ? 'index.html' : name), type = TYPES[path.extname(file)];
  if (!type || !file.startsWith(GAME + path.sep)) return null;
  try { return { body: await readFile(file), headers: { 'Content-Type': type, 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff' } }; } catch { return null; }
}

protocol.registerSchemesAsPrivileged([{ scheme: 'natt', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('force_high_performance_gpu');
Menu.setApplicationMenu(null);

// VR: spelet serveras bara till den här datorn (127.0.0.1) och öppnas i Edge, som har VR-stöd via Quest Link
let server = null;
function serve(port) {
  return new Promise((ok, no) => {
    const s = http.createServer(async (q, r) => { const f = q.method === 'GET' ? await load(q.url) : null; if (f) r.writeHead(200, { ...f.headers, 'Cache-Control': 'no-cache' }).end(f.body); else r.writeHead(404).end(); });
    s.once('error', no); s.listen(port, '127.0.0.1', () => ok(s));
  });
}
async function openVR() {
  try {
    server ??= await serve(47374).catch(() => serve(0));
    const url = `http://127.0.0.1:${server.address().port}/`;
    try { await shell.openExternal('microsoft-edge:' + url); } catch { await shell.openExternal(url); }
    return true;
  } catch { return false; }
}

let win = null;
// Fönstret visas först när spelet har sagt om det ska vara helskärm, så att det inte blinkar till
function reveal() { if (win && !win.isVisible() && !win.isMinimized()) { win.show(); win.focus(); } }
function create() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 560, backgroundColor: '#050807', show: false, title: 'Nattpasset',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  setTimeout(reveal, 4000); // om sidan inte hört av sig
  win.on('enter-full-screen', () => win.webContents.send('full', true));
  win.on('leave-full-screen', () => win.webContents.send('full', false));
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11' && !k.isAutoRepeat) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.on('closed', () => { win = null; });
  win.loadURL('natt://spel/');
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('natt', async q => { const f = await load(q.url); return f ? new Response(f.body, { headers: f.headers }) : new Response('', { status: 404 }); });
    session.defaultSession.setSpellCheckerLanguages([]); session.defaultSession.setSpellCheckerEnabled(false); // annars hämtas ordlistor från nätet
    session.defaultSession.setPermissionRequestHandler((w, what, done, d) => done(what === 'pointerLock' || what === 'fullscreen' || (what === 'media' && !!d?.mediaTypes?.length && d.mediaTypes.every(t => t === 'audio')))); // mikrofonen bara när spelaren själv slår på den
    ipcMain.on('quit', () => app.quit());
    ipcMain.on('full', (e, v) => { if (win && win.isFullScreen() !== v) win.setFullScreen(v); reveal(); });
    ipcMain.handle('vr', async () => { const ok = await openVR(); if (ok) win?.minimize(); return ok; });
    create();
  });
  app.on('window-all-closed', () => app.quit());
}

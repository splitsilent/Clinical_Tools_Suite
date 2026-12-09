const { app, BrowserWindow, dialog, protocol, session } = require('electron');
const { readFile } = require('node:fs/promises');
const path = require('node:path');

const scheme = 'clinical';
const origin = 'clinical://tools';
const entry = origin + '/index.html';
const site = path.join(__dirname, 'dist', 'web');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ico': 'image/x-icon',
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.icc': 'application/octet-stream',
};
const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self' blob:",
  "connect-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join('; ');

protocol.registerSchemesAsPrivileged([{
  scheme,
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
}]);
app.enableSandbox();
app.commandLine.appendSwitch('disable-background-networking');

function isLocalURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === scheme + ':' && url.host === 'tools' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function assetPath(value) {
  if (!isLocalURL(value)) return null;
  const pathname = new URL(value).pathname;
  // These paths are relative to the packaged web output, which contains only public app assets.
  const isAsset = pathname === '/index.html'
    || /^\/src\/(?:[\w-]+\/)*[\w-]+\.(?:mjs|css)$/.test(pathname)
    || /^\/assets\/[\w-]+\.ico$/.test(pathname)
    || /^\/vendor\/pdfjs\/wasm\/(?:jbig2|openjpeg)_nowasm_fallback\.js$/.test(pathname)
    || /^\/vendor\/pdfjs\/(?:[\w-]+\/)*[\w.-]+\.(?:mjs|bcmap|pfb|ttf|icc)$/.test(pathname);
  return isAsset ? path.join(site, pathname.slice(1)) : null;
}

async function serveAsset(request) {
  const file = assetPath(request.url);
  if (request.method !== 'GET' || !file) return new Response(null, { status: 404 });
  try {
    return new Response(await readFile(file), {
      headers: {
        'Content-Type': mimeTypes[path.extname(file)],
        'Content-Security-Policy': policy,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}

function allowClipboard(contents, permission, requestingURL, details) {
  // Chromium's sanitized-write permission does not allow reading clipboard contents.
  return permission === 'clipboard-sanitized-write'
    && contents?.getURL() === entry
    && isLocalURL(requestingURL)
    && details?.isMainFrame !== false;
}

function createSession() {
  // In-memory partition. Patient samples are never written by the app.
  const isolated = session.fromPartition('clinical-tools', { cache: false });
  isolated.protocol.handle(scheme, serveAsset);
  isolated.webRequest.onBeforeRequest((details, respond) => respond({ cancel: !assetPath(details.url) }));
  isolated.setPermissionCheckHandler(allowClipboard);
  isolated.setPermissionRequestHandler((contents, permission, respond, details) => {
    respond(allowClipboard(contents, permission, details.requestingUrl, details));
  });
  isolated.on('will-download', event => event.preventDefault());
  return isolated;
}

async function createWindow(isolated) {
  const window = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 360,
    minHeight: 420,
    show: false,
    backgroundColor: '#0f1216',
    icon: path.join(__dirname, 'dist', 'web', 'assets', 'icon.ico'),
    webPreferences: {
      session: isolated,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
    },
  });

  const contents = window.webContents;
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  for (const eventName of ['will-navigate', 'will-frame-navigate', 'will-redirect', 'will-attach-webview']) {
    contents.on(eventName, event => event.preventDefault());
  }

  contents.on('render-process-gone', (_event, details) => {
    if (details.reason === 'clean-exit' || window.isDestroyed()) return;
    dialog.showErrorBox('Clinical Tools Suite stopped', 'Reopen the app and start a new patient session.');
    window.destroy();
  });

  await window.loadURL(entry);
  if (!window.isDestroyed()) window.show();
}

function showStartupError() {
  dialog.showErrorBox('Clinical Tools Suite could not start', 'Reinstall the application or rebuild the local app assets with npm run build:web.');
  app.quit();
}

app.whenReady().then(async () => {
  const isolated = createSession();
  await createWindow(isolated);
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(isolated).catch(showStartupError);
  });
}).catch(showStartupError);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

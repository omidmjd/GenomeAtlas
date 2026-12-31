const { app, BrowserWindow, shell, dialog } = require("electron");
const http = require("node:http");
const net = require("node:net");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

app.setName("GenomicsAtlas");

const siteRoot = path.join(__dirname, "site");
const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

let siteServer;
let backendProcess;
let backendPort;

function getBackendExecutable() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "backend", "genomeatlas-api.exe")
    : path.join(__dirname, "..", "backend", "dist", "genomeatlas-api.exe");
}

function reservePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const port = probe.address().port;
      probe.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

function waitForApi(port, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const check = () => {
      if (!backendProcess || backendProcess.exitCode !== null) {
        reject(new Error("The local API process exited before becoming ready."));
        return;
      }
      const req = http.get({ hostname: "127.0.0.1", port, path: "/api/v1/health", timeout: 1500 }, (res) => {
        res.resume();
        if (res.statusCode === 200) resolve();
        else retry();
      });
      req.on("error", retry);
      req.on("timeout", () => req.destroy());
    };
    const retry = () => {
      if (Date.now() >= deadline) reject(new Error("Timed out waiting for the local API health endpoint."));
      else setTimeout(check, 500);
    };
    check();
  });
}

async function startBackend() {
  const executable = getBackendExecutable();
  if (!fs.existsSync(executable)) {
    throw new Error("Bundled FastAPI executable is missing. Build it with desktop/build-backend.ps1 before packaging.");
  }
  backendPort = await reservePort();
  const dataDir = path.join(app.getPath("userData"), "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, "genomeatlas.db").replace(/\\/g, "/");
  const seedPath = app.isPackaged
    ? path.join(process.resourcesPath, "backend", "genomeatlas-seed.db")
    : path.join(__dirname, "..", "backend", "dist", "genomeatlas-seed.db");
  if (!fs.existsSync(seedPath)) throw new Error("The offline HGNC seed database is missing.");
  if (!fs.existsSync(dbPath)) fs.copyFileSync(seedPath, dbPath);
  const env = {
    ...process.env,
    DATABASE_URL: `sqlite:///${dbPath}`,
    HGNC_SEED_DATABASE_PATH: seedPath,
    SCHEDULER_ENABLED: "true",
    PYTHONUNBUFFERED: "1",
  };
  backendProcess = spawn(executable, ["--host", "127.0.0.1", "--port", String(backendPort)], {
    env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
  });
  backendProcess.stdout.on("data", (chunk) => console.log("[GenomeAtlas API]", chunk.toString().trim()));
  backendProcess.stderr.on("data", (chunk) => console.error("[GenomeAtlas API]", chunk.toString().trim()));
  backendProcess.once("error", (error) => console.error("Could not start GenomeAtlas API:", error));
  await waitForApi(backendPort);
}

function proxyApi(req, res) {
  const upstream = http.request({
    hostname: "127.0.0.1", port: backendPort, method: req.method,
    path: req.url, headers: { ...req.headers, host: `127.0.0.1:${backendPort}` },
  }, (response) => {
    res.writeHead(response.statusCode || 502, response.headers);
    response.pipe(res);
  });
  upstream.on("error", () => {
    if (!res.headersSent) res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ detail: { code: "backend_unavailable", message: "GenomeAtlas local API is unavailable." } }));
  });
  req.pipe(upstream);
}

function startLocalSite() {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(path.join(siteRoot, "index.html"))) {
      reject(new Error("Frontend export is missing. Build/copy the frontend export into desktop/site before packaging."));
      return;
    }
    siteServer = http.createServer((req, res) => {
      if (req.url === "/api" || req.url.startsWith("/api/")) {
        proxyApi(req, res);
        return;
      }
      // Static export only prerenders known genes. Redirect all gene detail
      // URLs to the generic page, which resolves any human gene via local API.
      let requestedUrl;
      try { requestedUrl = new URL(req.url, "http://localhost"); }
      catch { res.writeHead(400).end("Bad request"); return; }
      const geneRoute = requestedUrl.pathname.match(new RegExp("^/genes/([^/]+)/?$", "i"));
      if (geneRoute) {
        let identifier;
        try { identifier = decodeURIComponent(geneRoute[1]); }
        catch { res.writeHead(400).end("Bad gene identifier"); return; }
        res.writeHead(302, {
          Location: `/gene/?identifier=${encodeURIComponent(identifier)}`,
          "Cache-Control": "no-store",
        });
        res.end();
        return;
      }
      let pathname;
      try { pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
      catch { res.writeHead(400).end("Bad request"); return; }
      const safePath = path.resolve(siteRoot, `.${pathname}`);
      if (safePath !== siteRoot && !safePath.startsWith(siteRoot + path.sep)) {
        res.writeHead(403).end("Forbidden");
        return;
      }
      const candidates = [safePath, path.join(safePath, "index.html"), safePath + ".html"];
      const file = candidates.find((candidate) => {
        try { return fs.statSync(candidate).isFile(); } catch { return false; }
      });
      if (!file) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Page not found"); return; }
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file).toLowerCase()] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store",
      });
      fs.createReadStream(file).pipe(res);
    });
    siteServer.once("error", reject);
    siteServer.listen(0, "127.0.0.1", () => resolve(`http://127.0.0.1:${siteServer.address().port}/`));
  });
}

async function createWindow() {
  await startBackend();
  const localUrl = await startLocalSite();
  const win = new BrowserWindow({
    width: 1440, height: 940, minWidth: 960, minHeight: 680,
    title: "GenomicsAtlas", autoHideMenuBar: true, backgroundColor: "#07111f",
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) shell.openExternal(url);
    return { action: "deny" };
  });
  await win.loadURL(localUrl);
}

function stopServices() {
  if (siteServer) siteServer.close();
  if (backendProcess && !backendProcess.killed) backendProcess.kill();
}
app.whenReady().then(createWindow).catch(async (error) => {
  console.error("GenomicsAtlas failed to start:", error);
  await dialog.showMessageBox({ type: "error", title: "GenomicsAtlas startup failed", message: error.message });
  stopServices();
  app.quit();
});
app.on("window-all-closed", () => { stopServices(); if (process.platform !== "darwin") app.quit(); });
app.on("before-quit", stopServices);

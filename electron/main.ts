import { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage } from "electron";
import { autoUpdater } from "electron-updater";
import log from "electron-log";
import path from "path";
import { fork, ChildProcess } from "child_process";
import net from "net";

autoUpdater.logger = log;

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let serverProcess: ChildProcess | null = null;
let serverPort: number = 0;

const isDev = !app.isPackaged;
const DEV_PORT = 3000;

function getDbDir(): string {
  if (isDev) return process.cwd();
  return app.getPath("userData");
}

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function startNextServer(): Promise<number> {
  if (isDev) return DEV_PORT;
  const port = await getFreePort();
  serverPort = port;

  const serverPath = path.join(process.resourcesPath, "standalone", "server.js");
  const env = { ...process.env, PORT: String(port), HOSTNAME: "localhost", TASKFLOW_DB_DIR: getDbDir() };

  serverProcess = fork(serverPath, [], { env, silent: true });
  serverProcess.stdout?.on("data", (d) => log.info("[next]", d.toString().trim()));
  serverProcess.stderr?.on("data", (d) => log.warn("[next]", d.toString().trim()));

  await new Promise<void>((resolve) => {
    const check = () => {
      const req = net.createConnection({ port, host: "localhost" }, () => { req.end(); resolve(); });
      req.on("error", () => setTimeout(check, 200));
    };
    check();
  });
  return port;
}

function createWindow(port: number) {
  mainWindow = new BrowserWindow({
    width: 1200, height: 800, minWidth: 800, minHeight: 600, title: "TaskFlow",
    webPreferences: {
      preload: isDev ? path.join(__dirname, "preload.js") : path.join(process.resourcesPath, "preload.js"),
      contextIsolation: true, nodeIntegration: false,
    },
    show: false,
  });
  mainWindow.loadURL(`http://localhost:${port}`);
  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.on("close", (e) => { e.preventDefault(); mainWindow?.hide(); });
}

function createTray() {
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setToolTip("TaskFlow");
  const contextMenu = Menu.buildFromTemplate([
    { label: "Show TaskFlow", click: () => mainWindow?.show() },
    { type: "separator" },
    { label: "Quit", click: () => app.quit() },
  ]);
  tray.setContextMenu(contextMenu);
  tray.on("double-click", () => mainWindow?.show());
}

// IPC Handlers
ipcMain.handle("app:get-version", () => app.getVersion());
ipcMain.handle("google-auth:start", async () => ({ success: false, error: "Not implemented yet" }));
ipcMain.handle("google-auth:status", async () => ({ authenticated: false }));
ipcMain.handle("google-drive:sync", async () => ({ success: false, error: "Not implemented yet" }));
ipcMain.handle("google-drive:status", async () => ({ enabled: false, lastSync: null }));
ipcMain.handle("updater:check", async () => isDev ? null : autoUpdater.checkForUpdates());
ipcMain.handle("updater:install", () => autoUpdater.quitAndInstall());

app.whenReady().then(async () => {
  log.info("TaskFlow starting...");
  log.info("DB dir:", getDbDir());
  const port = await startNextServer();
  log.info("Next.js server on port", port);
  createWindow(port);
  createTray();
  if (!isDev) setTimeout(() => autoUpdater.checkForUpdates(), 5000);
  autoUpdater.on("update-available", (info) => mainWindow?.webContents.send("updater:update-available", info));
  autoUpdater.on("update-downloaded", (info) => mainWindow?.webContents.send("updater:update-downloaded", info));
});

app.on("window-all-closed", () => { /* tray keeps app alive */ });
app.on("before-quit", () => { serverProcess?.kill(); serverProcess = null; mainWindow?.destroy(); });
app.on("activate", () => mainWindow?.show());

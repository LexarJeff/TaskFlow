const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  getVersion: () => ipcRenderer.invoke("app:get-version"),
  startGoogleAuth: () => ipcRenderer.invoke("google-auth:start"),
  getGoogleAuthStatus: () => ipcRenderer.invoke("google-auth:status"),
  triggerSync: () => ipcRenderer.invoke("google-drive:sync"),
  getSyncStatus: () => ipcRenderer.invoke("google-drive:status"),
  checkForUpdates: () => ipcRenderer.invoke("updater:check"),
  installUpdate: () => ipcRenderer.invoke("updater:install"),
  onUpdateAvailable: (cb: (info: any) => void) => {
    ipcRenderer.on("updater:update-available", (_e: any, info: any) => cb(info));
  },
  onUpdateDownloaded: (cb: (info: any) => void) => {
    ipcRenderer.on("updater:update-downloaded", (_e: any, info: any) => cb(info));
  },
});

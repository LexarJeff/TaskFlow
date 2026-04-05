interface ElectronAPI {
  getVersion: () => Promise<string>;
  startGoogleAuth: () => Promise<{ success: boolean; error?: string }>;
  getGoogleAuthStatus: () => Promise<{ authenticated: boolean }>;
  triggerSync: () => Promise<{ success: boolean; error?: string }>;
  getSyncStatus: () => Promise<{ enabled: boolean; lastSync: string | null }>;
  checkForUpdates: () => Promise<any>;
  installUpdate: () => void;
  onUpdateAvailable: (cb: (info: any) => void) => void;
  onUpdateDownloaded: (cb: (info: any) => void) => void;
}

interface Window {
  electronAPI?: ElectronAPI;
}

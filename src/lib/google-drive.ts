import { google } from "googleapis";
import { getGoogleAuth, updateGoogleAuth, closeDb } from "./db";
import fsNode from "fs";
import path from "path";

const SCOPES = ["https://www.googleapis.com/auth/drive.file"];
const FOLDER_NAME = "TaskFlow Backups";
const BACKUP_FILENAME = "taskflow-backup.db";

// These should be set via environment variables or a config file
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";

export function createOAuth2Client() {
  return new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, "http://localhost");
}

export function getAuthUrl(redirectPort: number): string {
  const client = createOAuth2Client();
  
  return client.generateAuthUrl({ access_type: "offline", scope: SCOPES, prompt: "consent", redirect_uri: "http://localhost:" + redirectPort + "/callback" });
}

export async function exchangeCode(code: string, redirectPort: number) {
  const client = createOAuth2Client();
  
  const { tokens } = await client.getToken({ code, redirect_uri: "http://localhost:" + redirectPort + "/callback" });
  updateGoogleAuth({
    access_token: tokens.access_token || null,
    refresh_token: tokens.refresh_token || null,
    token_expiry: tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null,
  });
  return tokens;
}

export function getAuthenticatedClient() {
  const auth = getGoogleAuth();
  if (!auth.access_token) return null;
  const client = createOAuth2Client();
  client.setCredentials({
    access_token: auth.access_token,
    refresh_token: auth.refresh_token,
    expiry_date: auth.token_expiry ? new Date(auth.token_expiry).getTime() : undefined,
  });
  client.on("tokens", (tokens) => {
    const updates: Record<string, string | null> = {};
    if (tokens.access_token) updates.access_token = tokens.access_token;
    if (tokens.expiry_date) updates.token_expiry = new Date(tokens.expiry_date).toISOString();
    updateGoogleAuth(updates);
  });
  return client;
}

async function getOrCreateFolder(drive: any): Promise<string> {
  const res = await drive.files.list({
    q: "name='" + FOLDER_NAME + "' and mimeType='application/vnd.google-apps.folder' and trashed=false",
    fields: "files(id)",
    spaces: "drive",
  });
  if (res.data.files?.length) return res.data.files[0].id;
  const folder = await drive.files.create({
    requestBody: { name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" },
    fields: "id",
  });
  return folder.data.id;
}

export async function uploadDatabase(dbPath: string): Promise<{ success: boolean; error?: string }> {
  const client = getAuthenticatedClient();
  if (!client) return { success: false, error: "Not authenticated" };

  try {
    const drive = google.drive({ version: "v3", auth: client });
    const auth = getGoogleAuth();
    const media = { mimeType: "application/x-sqlite3", body: fsNode.createReadStream(dbPath) };

    if (auth.drive_file_id) {
      await drive.files.update({ fileId: auth.drive_file_id, media, fields: "id" });
    } else {
      const folderId = await getOrCreateFolder(drive);
      const res = await drive.files.create({
        requestBody: { name: BACKUP_FILENAME, parents: [folderId] },
        media, fields: "id",
      });
      updateGoogleAuth({ drive_file_id: res.data.id || null });
    }
    updateGoogleAuth({ last_sync_at: new Date().toISOString(), last_sync_status: "success" });
    return { success: true };
  } catch (err: any) {
    const msg = err.message || "Upload failed";
    updateGoogleAuth({ last_sync_status: "error: " + msg });
    return { success: false, error: msg };
  }
}

export async function downloadDatabase(dbPath: string): Promise<{ success: boolean; error?: string }> {
  const client = getAuthenticatedClient();
  if (!client) return { success: false, error: "Not authenticated" };

  try {
    const auth = getGoogleAuth();
    if (!auth.drive_file_id) return { success: false, error: "No backup found on Drive" };

    const drive = google.drive({ version: "v3", auth: client });
    const res = await drive.files.get({ fileId: auth.drive_file_id, alt: "media" }, { responseType: "stream" });

    // Close current DB before overwriting
    closeDb();

    // Backup current file
    const bakPath = dbPath + ".bak";
    if (fsNode.existsSync(dbPath)) fsNode.copyFileSync(dbPath, bakPath);

    // Write downloaded file
    const dest = fsNode.createWriteStream(dbPath);
    await new Promise<void>((resolve, reject) => {
      (res.data as any).pipe(dest);
      dest.on("finish", resolve);
      dest.on("error", reject);
    });

    updateGoogleAuth({ last_sync_at: new Date().toISOString(), last_sync_status: "restored" });
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Download failed" };
  }
}

export async function getSyncStatus() {
  const auth = getGoogleAuth();
  return {
    authenticated: !!auth.access_token,
    syncEnabled: !!auth.sync_enabled,
    lastSyncAt: auth.last_sync_at,
    lastSyncStatus: auth.last_sync_status,
    hasBackup: !!auth.drive_file_id,
  };
}

export async function disconnectGoogle() {
  const client = getAuthenticatedClient();
  if (client) {
    try { await client.revokeCredentials(); } catch { /* ignore */ }
  }
  updateGoogleAuth({
    access_token: null, refresh_token: null, token_expiry: null,
    sync_enabled: 0, last_sync_status: "disconnected", drive_file_id: null,
  });
}

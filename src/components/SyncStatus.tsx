"use client";

import { useState, useEffect } from "react";
import { Cloud, CloudOff, RefreshCw, Settings } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface SyncState {
  authenticated: boolean;
  syncEnabled: boolean;
  lastSyncAt: string | null;
  lastSyncStatus: string;
  hasBackup: boolean;
}

export default function SyncStatus({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [status, setStatus] = useState<SyncState | null>(null);
  const [syncing, setSyncing] = useState(false);
  const isElectron = typeof window !== "undefined" && !!window.electronAPI;

  useEffect(() => {
    fetch("/api/sync/status").then((r) => r.json()).then(setStatus).catch(() => {});
  }, []);

  async function handleSync() {
    setSyncing(true);
    try {
      await fetch("/api/sync/trigger", { method: "POST" });
      const r = await fetch("/api/sync/status");
      setStatus(await r.json());
    } catch { /* ignore */ }
    finally { setSyncing(false); }
  }

  if (!status) return null;

  const isOk = status.lastSyncStatus === "success" || status.lastSyncStatus === "restored";
  const isError = status.lastSyncStatus?.startsWith("error");

  return (
    <div className="mt-auto pt-4 border-t border-border">
      <div className="flex items-center gap-2 px-2 py-1.5">
        {status.authenticated ? (
          <Cloud size={16} className={isError ? "text-danger" : isOk ? "text-success" : "text-muted"} />
        ) : (
          <CloudOff size={16} className="text-muted" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium truncate">
            {status.authenticated ? "Google Drive" : "Not connected"}
          </p>
          {status.lastSyncAt && (
            <p className="text-xs text-muted truncate">
              {formatDistanceToNow(new Date(status.lastSyncAt), { addSuffix: true })}
            </p>
          )}
        </div>
        {status.authenticated && (
          <button onClick={handleSync} disabled={syncing}
            className="rounded p-1 text-muted hover:text-primary transition-colors" title="Sync now">
            <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
          </button>
        )}
        <button onClick={onOpenSettings}
          className="rounded p-1 text-muted hover:text-primary transition-colors" title="Sync settings">
          <Settings size={14} />
        </button>
      </div>
    </div>
  );
}

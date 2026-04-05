"use client";

import { useState, useEffect } from "react";
import { X, Cloud, CloudOff, Download, Trash2 } from "lucide-react";

interface SyncSettingsProps {
  open: boolean;
  onClose: () => void;
}

export default function SyncSettings({ open, onClose }: SyncSettingsProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (open) {
      fetch("/api/auth/google").then((r) => r.json()).then((d) => setAuthenticated(d.authenticated)).catch(() => {});
    }
  }, [open]);

  async function handleConnect() {
    if (typeof window !== "undefined" && window.electronAPI) {
      setLoading(true);
      const result = await window.electronAPI.startGoogleAuth();
      if (result.success) { setAuthenticated(true); setMessage("Connected!"); }
      else setMessage(result.error || "Failed to connect");
      setLoading(false);
    } else {
      setMessage("Google Drive sync requires the desktop app");
    }
  }

  async function handleDisconnect() {
    setLoading(true);
    await fetch("/api/auth/google", { method: "DELETE" });
    setAuthenticated(false);
    setMessage("Disconnected");
    setLoading(false);
  }

  async function handleRestore() {
    setLoading(true);
    setMessage("Restoring from backup...");
    const res = await fetch("/api/sync/restore", { method: "POST" });
    const data = await res.json();
    setMessage(data.success ? "Restored successfully! Reload the page." : data.error || "Restore failed");
    setLoading(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-card border border-border p-6 shadow-xl mx-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Sync Settings</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-sidebar transition-colors"><X size={20} /></button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg border border-border">
            {authenticated ? <Cloud size={20} className="text-success" /> : <CloudOff size={20} className="text-muted" />}
            <div className="flex-1">
              <p className="text-sm font-medium">{authenticated ? "Google Drive Connected" : "Not Connected"}</p>
              <p className="text-xs text-muted">{authenticated ? "Your tasks are backed up to Google Drive" : "Connect to back up your tasks"}</p>
            </div>
          </div>

          {!authenticated ? (
            <button onClick={handleConnect} disabled={loading}
              className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors disabled:opacity-50">
              {loading ? "Connecting..." : "Connect Google Drive"}
            </button>
          ) : (
            <div className="space-y-2">
              <button onClick={handleRestore} disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-sidebar transition-colors disabled:opacity-50">
                <Download size={14} /> Restore from Backup
              </button>
              <button onClick={handleDisconnect} disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-danger/30 px-4 py-2 text-sm font-medium text-danger hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50">
                <Trash2 size={14} /> Disconnect Google Drive
              </button>
            </div>
          )}

          {message && <p className="text-xs text-center text-muted">{message}</p>}
        </div>
      </div>
    </div>
  );
}

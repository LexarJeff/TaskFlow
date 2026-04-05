"use client";

import { useState, useEffect } from "react";
import { Download } from "lucide-react";

export default function UpdateNotification() {
  const [updateReady, setUpdateReady] = useState(false);
  const [version, setVersion] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.electronAPI) {
      window.electronAPI.onUpdateDownloaded((info: any) => {
        setUpdateReady(true);
        setVersion(info?.version || "");
      });
    }
  }, []);

  if (!updateReady) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 rounded-xl border border-border bg-card p-4 shadow-lg max-w-sm">
      <div className="flex items-center gap-3">
        <Download size={20} className="text-primary shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-medium">Update available{version ? ` (v${version})` : ""}</p>
          <p className="text-xs text-muted">Restart to install the latest version.</p>
        </div>
        <button
          onClick={() => window.electronAPI?.installUpdate()}
          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-hover transition-colors"
        >
          Restart
        </button>
      </div>
    </div>
  );
}

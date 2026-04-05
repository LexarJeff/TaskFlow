"use client";

import SyncStatus from "./SyncStatus";
import {
  LayoutDashboard, Inbox, Briefcase, User, AlertTriangle,
  DollarSign, Heart, ShoppingCart, CheckCircle2, Clock, ListTodo, XCircle,
} from "lucide-react";

const CATEGORY_ITEMS = [
  { key: "all", label: "All Tasks", icon: LayoutDashboard },
  { key: "general", label: "General", icon: Inbox },
  { key: "work", label: "Work", icon: Briefcase },
  { key: "personal", label: "Personal", icon: User },
  { key: "urgent", label: "Urgent", icon: AlertTriangle },
  { key: "finance", label: "Finance", icon: DollarSign },
  { key: "health", label: "Health", icon: Heart },
  { key: "shopping", label: "Shopping", icon: ShoppingCart },
];

const STATUS_ITEMS = [
  { key: "all", label: "All Statuses", icon: ListTodo },
  { key: "pending", label: "Pending", icon: Clock },
  { key: "in_progress", label: "In Progress", icon: ListTodo },
  { key: "completed", label: "Completed", icon: CheckCircle2 },
  { key: "cancelled", label: "Cancelled", icon: XCircle },
];

interface SidebarProps {
  onOpenSyncSettings: () => void;
  activeCategory: string;
  activeStatus: string;
  onCategoryChange: (cat: string) => void;
  onStatusChange: (status: string) => void;
  taskCounts: Record<string, number>;
}

export default function Sidebar({ activeCategory, activeStatus, onCategoryChange, onStatusChange, taskCounts, onOpenSyncSettings }: SidebarProps) {
  return (
    <aside className="w-64 shrink-0 border-r border-border bg-sidebar p-4 hidden md:flex md:flex-col">
      <div className="mb-6">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2 px-2">Categories</h2>
        <nav className="space-y-0.5">
          {CATEGORY_ITEMS.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => onCategoryChange(key)}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors ${activeCategory === key ? "bg-primary-light text-primary font-medium" : "text-foreground/70 hover:bg-primary-light/50"}`}>
              <Icon size={16} />
              <span className="flex-1 text-left">{label}</span>
              {key !== "all" && taskCounts[key] ? <span className="text-xs text-muted">{taskCounts[key]}</span> : null}
            </button>
          ))}
        </nav>
      </div>
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2 px-2">Status</h2>
        <nav className="space-y-0.5">
          {STATUS_ITEMS.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => onStatusChange(key)}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors ${activeStatus === key ? "bg-primary-light text-primary font-medium" : "text-foreground/70 hover:bg-primary-light/50"}`}>
              <Icon size={16} />
              <span className="flex-1 text-left">{label}</span>
            </button>
          ))}
        </nav>
      </div>
      <SyncStatus onOpenSettings={onOpenSyncSettings} />
    </aside>
  );
}

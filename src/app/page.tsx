"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Search, RefreshCw } from "lucide-react";
import type { Task } from "@/lib/types";
import TaskCard from "@/components/TaskCard";
import TaskModal from "@/components/TaskModal";
import Sidebar from "@/components/Sidebar";
import SyncSettings from "@/components/SyncSettings";
import UpdateNotification from "@/components/UpdateNotification";


export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeStatus, setActiveStatus] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [syncSettingsOpen, setSyncSettingsOpen] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks");
      if (res.ok) { const data = await res.json(); setTasks(data); }
    } catch (err) { console.error("Failed to fetch:", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  async function handleSave(taskData: Partial<Task>) {
    try {
      if (taskData.id) {
        const res = await fetch(`/api/tasks/${taskData.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(taskData),
        });
        if (res.ok) { const u = await res.json(); setTasks((p) => p.map((t) => (t.id === u.id ? u : t))); }
      } else {
        const res = await fetch("/api/tasks", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(taskData),
        });
        if (res.ok) { const c = await res.json(); setTasks((p) => [c, ...p]); }
      }
    } catch (err) { console.error("Save failed:", err); }
  }

  async function handleStatusChange(id: number, status: string) {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) { const u = await res.json(); setTasks((p) => p.map((t) => (t.id === id ? u : t))); }
    } catch (err) { console.error("Status update failed:", err); }
  }

  async function handleDelete(id: number) {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (res.ok) { setTasks((p) => p.filter((t) => t.id !== id)); }
    } catch (err) { console.error("Delete failed:", err); }
  }

  function handleEdit(task: Task) { setEditingTask(task); setModalOpen(true); }

  const filteredTasks = tasks.filter((task) => {
    if (activeCategory !== "all" && task.category !== activeCategory) return false;
    if (activeStatus !== "all" && task.status !== activeStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!task.title.toLowerCase().includes(q) && !task.description.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const taskCounts: Record<string, number> = {};
  for (const t of tasks) { taskCounts[t.category] = (taskCounts[t.category] || 0) + 1; }

  const stats = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  return (
    <div className="flex flex-col h-full">
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">TaskFlow</h1>
            <p className="text-sm text-muted">Smart task management</p>
          </div>
          <button onClick={() => { setEditingTask(null); setModalOpen(true); }}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors">
            <Plus size={16} /> New Task
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar activeCategory={activeCategory} activeStatus={activeStatus}
          onCategoryChange={setActiveCategory} onStatusChange={setActiveStatus} taskCounts={taskCounts}
          onOpenSyncSettings={() => setSyncSettingsOpen(true)} />

        <main className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs text-muted font-medium">Total</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs text-muted font-medium">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs text-muted font-medium">In Progress</p>
              <p className="text-2xl font-bold text-blue-600">{stats.inProgress}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs text-muted font-medium">Completed</p>
              <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 mb-4">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <button onClick={fetchTasks} className="rounded-lg border border-border p-2 text-muted hover:bg-sidebar transition-colors" title="Refresh">
              <RefreshCw size={16} />
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <RefreshCw size={24} className="animate-spin text-muted" />
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted">
              <p className="text-lg font-medium">No tasks found</p>
              <p className="text-sm mt-1">
                {tasks.length === 0 ? "Create your first task to get started!" : "Try adjusting your filters or search."}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTasks.map((task) => (
                <TaskCard key={task.id} task={task} onStatusChange={handleStatusChange} onDelete={handleDelete} onEdit={handleEdit} />
              ))}
            </div>
          )}
        </main>
      </div>

      <SyncSettings open={syncSettingsOpen} onClose={() => setSyncSettingsOpen(false)} />
      <UpdateNotification />
      <TaskModal task={editingTask} open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTask(null); }} onSave={handleSave} />
    </div>
  );
}

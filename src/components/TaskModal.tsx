"use client";
import type { Task } from "@/lib/types";

import { useState, useEffect } from "react";
import { X, Sparkles, Loader2 } from "lucide-react";


interface TaskModalProps {
  task?: Task | null;
  open: boolean;
  onClose: () => void;
  onSave: (task: Partial<Task>) => void;
}

const CATEGORIES = ["general", "work", "personal", "urgent", "finance", "health", "shopping"];
const PRIORITIES = ["low", "medium", "high", "urgent"];
const STATUSES = ["pending", "in_progress", "completed", "cancelled"];

export default function TaskModal({ task, open, onClose, onSave }: TaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("pending");
  const [dueDate, setDueDate] = useState("");
  const [reminderAt, setReminderAt] = useState("");
  const [categorizing, setCategorizing] = useState(false);
  const isEditing = !!task?.id;

  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setDescription(task.description || "");
      setCategory(task.category || "general");
      setPriority(task.priority || "medium");
      setStatus(task.status || "pending");
      setDueDate(task.due_date?.slice(0, 10) || "");
      setReminderAt(task.reminder_at?.slice(0, 16) || "");
    } else {
      setTitle(""); setDescription(""); setCategory("general");
      setPriority("medium"); setStatus("pending"); setDueDate(""); setReminderAt("");
    }
  }, [task, open]);

  async function handleAICategorize() {
    if (!title.trim()) return;
    setCategorizing(true);
    try {
      const res = await fetch("/api/ollama/categorize", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });
      if (res.ok) { const data = await res.json(); setCategory(data.category); setPriority(data.priority); }
    } catch { /* Ollama unavailable */ } finally { setCategorizing(false); }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({ ...(task?.id ? { id: task.id } : {}), title: title.trim(), description: description.trim(), category, priority, status, due_date: dueDate || null, reminder_at: reminderAt || null });
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-card border border-border p-6 shadow-xl mx-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{isEditing ? "Edit Task" : "New Task"}</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-sidebar transition-colors"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <div className="flex gap-2">
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be done?" className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" autoFocus required />
              <button type="button" onClick={handleAICategorize} disabled={!title.trim() || categorizing} className="inline-flex items-center gap-1 rounded-lg bg-primary-light px-3 py-2 text-sm font-medium text-primary hover:bg-primary hover:text-white transition-colors disabled:opacity-50" title="AI auto-categorize">
                {categorizing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} AI
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add details..." rows={3} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                {CATEGORIES.map((c) => (<option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                {PRIORITIES.map((p) => (<option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>))}
              </select>
            </div>
          </div>
          {isEditing && (
            <div>
              <label className="block text-sm font-medium mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                {STATUSES.map((s) => (<option key={s} value={s}>{s.replace("_", " ").replace(/w/g, (l) => l.toUpperCase())}</option>))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Reminder</label>
              <input type="datetime-local" value={reminderAt} onChange={(e) => setReminderAt(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-muted hover:bg-sidebar transition-colors">Cancel</button>
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors">{isEditing ? "Save Changes" : "Create Task"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

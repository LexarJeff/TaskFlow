"use client";
import type { Task } from "@/lib/types";

import { Calendar, Clock, Mail, CheckCircle2, Circle, Trash2, Pencil } from "lucide-react";
import StatusBadge from "./StatusBadge";
import PriorityBadge from "./PriorityBadge";
import CategoryBadge from "./CategoryBadge";
import { format } from "date-fns";


interface TaskCardProps {
  task: Task;
  onStatusChange: (id: number, status: string) => void;
  onDelete: (id: number) => void;
  onEdit: (task: Task) => void;
}

export default function TaskCard({ task, onStatusChange, onDelete, onEdit }: TaskCardProps) {
  const isCompleted = task.status === "completed";

  function cycleStatus() {
    const next: Record<string, string> = {
      pending: "in_progress",
      in_progress: "completed",
      completed: "pending",
      cancelled: "pending",
    };
    onStatusChange(task.id, next[task.status] ?? "pending");
  }

  return (
    <div
      className={`group rounded-xl border border-border bg-card p-4 transition-all hover:shadow-md ${
        isCompleted ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={cycleStatus}
          className="mt-0.5 shrink-0 text-muted hover:text-primary transition-colors"
          title="Toggle status"
        >
          {isCompleted ? (
            <CheckCircle2 size={20} className="text-success" />
          ) : (
            <Circle size={20} />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3
              className={`font-medium text-sm ${
                isCompleted ? "line-through text-muted" : ""
              }`}
            >
              {task.title}
            </h3>
            {task.source === "email" && (
              <span title={`From: ${task.email_from}`}><Mail size={14} className="text-muted" /></span>
            )}
          </div>

          {task.description && (
            <p className="mt-1 text-xs text-muted line-clamp-2">{task.description}</p>
          )}

          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <CategoryBadge category={task.category} />
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />

            {task.due_date && (
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Calendar size={12} />
                {format(new Date(task.due_date), "MMM d, yyyy")}
              </span>
            )}

            {task.reminder_at && (
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Clock size={12} />
                Reminder set
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(task)}
            className="rounded-lg p-1.5 text-muted hover:bg-primary-light hover:text-primary transition-colors"
            title="Edit task"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-danger dark:hover:bg-red-900/20 transition-colors"
            title="Delete task"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

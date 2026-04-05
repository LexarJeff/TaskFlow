import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.env.TASKFLOW_DB_DIR || process.cwd(), "taskflow.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'general',
      priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'in_progress', 'completed', 'cancelled')),
      due_date TEXT,
      reminder_at TEXT,
      reminder_sent INTEGER DEFAULT 0,
      source TEXT DEFAULT 'manual' CHECK(source IN ('manual', 'email')),
      email_id TEXT,
      email_from TEXT,
      email_subject TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      color TEXT DEFAULT '#6B7280',
      icon TEXT DEFAULT 'folder'
    );

    CREATE TABLE IF NOT EXISTS gmail_settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      access_token TEXT,
      refresh_token TEXT,
      token_expiry TEXT,
      last_sync TEXT,
      sync_enabled INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS google_auth (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      access_token TEXT,
      refresh_token TEXT,
      token_expiry TEXT,
      sync_enabled INTEGER DEFAULT 0,
      last_sync_at TEXT,
      last_sync_status TEXT DEFAULT 'never',
      drive_file_id TEXT
    );

    CREATE TABLE IF NOT EXISTS user_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rule TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    INSERT OR IGNORE INTO categories (name, color, icon) VALUES
      ('general', '#6B7280', 'inbox'),
      ('work', '#3B82F6', 'briefcase'),
      ('personal', '#10B981', 'user'),
      ('urgent', '#EF4444', 'alert-triangle'),
      ('finance', '#F59E0B', 'dollar-sign'),
      ('health', '#EC4899', 'heart'),
      ('shopping', '#8B5CF6', 'shopping-cart');
  `);
}

export interface Task {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "pending" | "in_progress" | "completed" | "cancelled";
  due_date: string | null;
  reminder_at: string | null;
  reminder_sent: number;
  source: "manual" | "email";
  email_id: string | null;
  email_from: string | null;
  email_subject: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export function getAllTasks(filters?: {
  status?: string;
  category?: string;
  priority?: string;
}): Task[] {
  const db = getDb();
  let query = "SELECT * FROM tasks WHERE 1=1";
  const params: string[] = [];

  if (filters?.status) {
    query += " AND status = ?";
    params.push(filters.status);
  }
  if (filters?.category) {
    query += " AND category = ?";
    params.push(filters.category);
  }
  if (filters?.priority) {
    query += " AND priority = ?";
    params.push(filters.priority);
  }

  query += " ORDER BY CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END, due_date ASC NULLS LAST, created_at DESC";

  return db.prepare(query).all(...params) as Task[];
}

export function getTaskById(id: number): Task | undefined {
  return getDb().prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Task | undefined;
}

export function createTask(task: Partial<Task>): Task {
  const db = getDb();
  const stmt = db.prepare(
    "INSERT INTO tasks (title, description, category, priority, status, due_date, reminder_at, source, email_id, email_from, email_subject) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const result = stmt.run(
    task.title,
    task.description || "",
    task.category || "general",
    task.priority || "medium",
    task.status || "pending",
    task.due_date || null,
    task.reminder_at || null,
    task.source || "manual",
    task.email_id || null,
    task.email_from || null,
    task.email_subject || null
  );
  return getTaskById(result.lastInsertRowid as number)!;
}

export function updateTask(id: number, updates: Partial<Task>): Task | undefined {
  const db = getDb();
  const fields: string[] = [];
  const values: (string | number | null)[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (key === "id" || key === "created_at") continue;
    fields.push(key + " = ?");
    values.push(value as string | number | null);
  }

  if (updates.status === "completed") {
    fields.push("completed_at = datetime('now')");
  }

  fields.push("updated_at = datetime('now')");
  values.push(id);

  db.prepare("UPDATE tasks SET " + fields.join(", ") + " WHERE id = ?").run(...values);
  return getTaskById(id);
}

export function deleteTask(id: number): boolean {
  const result = getDb().prepare("DELETE FROM tasks WHERE id = ?").run(id);
  return result.changes > 0;
}

export function getCategories() {
  return getDb().prepare("SELECT * FROM categories ORDER BY name").all();
}

export function getGmailSettings() {
  const db = getDb();
  let settings = db.prepare("SELECT * FROM gmail_settings WHERE id = 1").get();
  if (!settings) {
    db.prepare("INSERT INTO gmail_settings (id) VALUES (1)").run();
    settings = db.prepare("SELECT * FROM gmail_settings WHERE id = 1").get();
  }
  return settings;
}

export function updateGmailSettings(updates: Record<string, string | number | null>) {
  const db = getDb();
  const fields = Object.keys(updates).map((k) => k + " = ?");
  const values = Object.values(updates);
  db.prepare("UPDATE gmail_settings SET " + fields.join(", ") + " WHERE id = 1").run(...values);
}

export function getUserRules(): string[] {
  return (getDb().prepare("SELECT rule FROM user_rules ORDER BY created_at").all() as { rule: string }[]).map((r) => r.rule);
}

export function addUserRule(rule: string) {
  getDb().prepare("INSERT INTO user_rules (rule) VALUES (?)").run(rule);
}

export function deleteUserRule(id: number) {
  getDb().prepare("DELETE FROM user_rules WHERE id = ?").run(id);
}

export function getDueTasks(): Task[] {
  return getDb()
    .prepare(
      "SELECT * FROM tasks WHERE status IN ('pending', 'in_progress') AND reminder_at IS NOT NULL AND reminder_sent = 0 AND reminder_at <= datetime('now') ORDER BY reminder_at ASC"
    )
    .all() as Task[];
}

export function markReminderSent(id: number) {
  getDb().prepare("UPDATE tasks SET reminder_sent = 1 WHERE id = ?").run(id);
}

// Google Auth helpers
export interface GoogleAuth {
  id: number;
  access_token: string | null;
  refresh_token: string | null;
  token_expiry: string | null;
  sync_enabled: number;
  last_sync_at: string | null;
  last_sync_status: string;
  drive_file_id: string | null;
}

export function getGoogleAuth(): GoogleAuth {
  const db = getDb();
  let auth = db.prepare("SELECT * FROM google_auth WHERE id = 1").get() as GoogleAuth | undefined;
  if (!auth) {
    db.prepare("INSERT INTO google_auth (id) VALUES (1)").run();
    auth = db.prepare("SELECT * FROM google_auth WHERE id = 1").get() as GoogleAuth;
  }
  return auth;
}

export function updateGoogleAuth(updates: Record<string, string | number | null>) {
  const db = getDb();
  const fields = Object.keys(updates).map((k) => k + " = ?");
  const values = Object.values(updates);
  db.prepare("UPDATE google_auth SET " + fields.join(", ") + " WHERE id = 1").run(...values);
}

export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

export interface Task {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  due_date: string | null;
  reminder_at: string | null;
  reminder_sent: number;
  source: string;
  email_id: string | null;
  email_from: string | null;
  email_subject: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

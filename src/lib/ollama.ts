const OLLAMA_BASE_URL = "http://localhost:11434";
const MODEL = "mistral";

type TaskCategory =
  | "general"
  | "work"
  | "personal"
  | "urgent"
  | "finance"
  | "health"
  | "shopping";

type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface ExtractedTask {
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  due_date: string | null;
}

export interface CategorizeResult {
  category: TaskCategory;
  priority: TaskPriority;
}

export async function isOllamaRunning(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getAvailableModels(): Promise<string[]> {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.models ?? []).map((m: { name: string }) => m.name);
  } catch {
    return [];
  }
}

async function generate(prompt: string): Promise<string> {
  const res = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      prompt,
      stream: false,
      options: {
        temperature: 0.1,
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama API error ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data.response ?? "";
}

function parseJsonFromResponse<T>(raw: string): T {
  // Try to extract JSON from markdown code fences or raw response
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = fenceMatch ? fenceMatch[1].trim() : raw.trim();

  // Find the first [ or { and parse from there
  const startArray = jsonStr.indexOf("[");
  const startObject = jsonStr.indexOf("{");
  let start: number;

  if (startArray === -1 && startObject === -1) {
    throw new Error("No JSON found in Ollama response");
  } else if (startArray === -1) {
    start = startObject;
  } else if (startObject === -1) {
    start = startArray;
  } else {
    start = Math.min(startArray, startObject);
  }

  return JSON.parse(jsonStr.slice(start));
}

export async function extractTasksFromEmail(
  emailBody: string,
  emailFrom: string,
  emailSubject: string,
  userRules: string[]
): Promise<ExtractedTask[]> {
  const rulesSection =
    userRules.length > 0
      ? `\nUser-defined rules (apply these when extracting tasks):\n${userRules.map((r) => `- ${r}`).join("\n")}\n`
      : "";

  const prompt = `You are a task extraction assistant. Analyze the following email and extract all actionable tasks from it. Return ONLY a JSON array of task objects with no additional text.

Each task object must have these exact fields:
- "title": string — short, actionable task title
- "description": string — brief description with relevant context from the email
- "category": one of "general", "work", "personal", "urgent", "finance", "health", "shopping"
- "priority": one of "low", "medium", "high", "urgent"
- "due_date": ISO 8601 date string if a deadline is mentioned, otherwise null
${rulesSection}
Email from: ${emailFrom}
Email subject: ${emailSubject}
Email body:
${emailBody}

Respond with ONLY the JSON array. If there are no actionable tasks, return an empty array [].`;

  const raw = await generate(prompt);
  return parseJsonFromResponse<ExtractedTask[]>(raw);
}

export async function categorizeTask(
  title: string,
  description: string
): Promise<CategorizeResult> {
  const prompt = `You are a task categorization assistant. Given the following task, suggest the best category and priority level. Return ONLY a JSON object with no additional text.

The JSON object must have these exact fields:
- "category": one of "general", "work", "personal", "urgent", "finance", "health", "shopping"
- "priority": one of "low", "medium", "high", "urgent"

Task title: ${title}
Task description: ${description}

Respond with ONLY the JSON object.`;

  const raw = await generate(prompt);
  return parseJsonFromResponse<CategorizeResult>(raw);
}

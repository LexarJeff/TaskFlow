import { NextRequest, NextResponse } from "next/server";
import {
  isOllamaRunning,
  getAvailableModels,
  extractTasksFromEmail,
} from "@/lib/ollama";
import { getUserRules } from "@/lib/db";

export async function GET() {
  const running = await isOllamaRunning();
  const models = running ? await getAvailableModels() : [];

  return NextResponse.json({ running, models });
}

interface EmailInput {
  body: string;
  from: string;
  subject: string;
}

export async function POST(request: NextRequest) {
  try {
    const { emails } = (await request.json()) as { emails: EmailInput[] };

    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return NextResponse.json(
        { error: "Request must include a non-empty emails array" },
        { status: 400 }
      );
    }

    const running = await isOllamaRunning();
    if (!running) {
      return NextResponse.json(
        { error: "Ollama is not running. Start it with `ollama serve`." },
        { status: 503 }
      );
    }

    const userRules = await getUserRules();

    const results = await Promise.all(
      emails.map(async (email) => {
        const tasks = await extractTasksFromEmail(
          email.body,
          email.from,
          email.subject,
          userRules
        );
        return { email: { from: email.from, subject: email.subject }, tasks };
      })
    );

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Ollama extraction error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to extract tasks",
      },
      { status: 500 }
    );
  }
}

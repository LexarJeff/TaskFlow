import { NextRequest, NextResponse } from "next/server";
import { isOllamaRunning, categorizeTask } from "@/lib/ollama";

export async function POST(request: NextRequest) {
  try {
    const { title, description } = (await request.json()) as {
      title: string;
      description: string;
    };

    if (!title || typeof title !== "string") {
      return NextResponse.json(
        { error: "Request must include a title string" },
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

    const result = await categorizeTask(title, description ?? "");

    return NextResponse.json(result);
  } catch (error) {
    console.error("Ollama categorization error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to categorize task",
      },
      { status: 500 }
    );
  }
}

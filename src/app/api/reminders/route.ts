import { NextRequest, NextResponse } from "next/server";
import { getDueTasks, markReminderSent } from "@/lib/db";

export async function GET(_request: NextRequest) {
  try {
    const tasks = await getDueTasks();
    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Error fetching due reminders:", error);
    return NextResponse.json(
      { error: "Failed to fetch due reminders" },
      { status: 500 }
    );
  }
}

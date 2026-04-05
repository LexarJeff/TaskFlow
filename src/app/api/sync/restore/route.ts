import { NextResponse } from "next/server";
import { downloadDatabase } from "@/lib/google-drive";
import path from "path";

export async function POST() {
  try {
    const dbPath = path.join(process.env.TASKFLOW_DB_DIR || process.cwd(), "taskflow.db");
    const result = await downloadDatabase(dbPath);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Sync restore error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

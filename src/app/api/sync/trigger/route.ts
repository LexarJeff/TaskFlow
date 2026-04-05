import { NextResponse } from "next/server";
import { uploadDatabase } from "@/lib/google-drive";
import path from "path";

export async function POST() {
  try {
    const dbPath = path.join(process.env.TASKFLOW_DB_DIR || process.cwd(), "taskflow.db");
    const result = await uploadDatabase(dbPath);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Sync trigger error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

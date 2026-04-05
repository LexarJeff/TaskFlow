import { NextResponse } from "next/server";
import { getSyncStatus } from "@/lib/google-drive";

export async function GET() {
  try {
    const status = await getSyncStatus();
    return NextResponse.json(status);
  } catch (error) {
    console.error("Sync status error:", error);
    return NextResponse.json({ error: "Failed to get sync status" }, { status: 500 });
  }
}

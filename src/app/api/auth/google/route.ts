import { NextResponse } from "next/server";
import { getSyncStatus, disconnectGoogle } from "@/lib/google-drive";

export async function GET() {
  try {
    const status = await getSyncStatus();
    return NextResponse.json({ authenticated: status.authenticated });
  } catch (error) {
    console.error("Google auth status error:", error);
    return NextResponse.json({ error: "Failed to check auth" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    await disconnectGoogle();
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Google disconnect error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

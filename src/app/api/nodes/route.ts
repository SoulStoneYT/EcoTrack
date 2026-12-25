import { NextResponse } from "next/server";
import { listEsp32Nodes } from "@/backend/services/nodes";

/** GET /api/nodes — Public ESP32 node health and configuration metadata (secrets excluded). */
export async function GET() {
  const items = await listEsp32Nodes();
  return NextResponse.json({ items });
}

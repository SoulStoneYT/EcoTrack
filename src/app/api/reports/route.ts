import { NextResponse } from "next/server";
import { listPublishedReports } from "@/backend/services/reports";

/** GET /api/reports — Lists published monthly water quality reports. */
export async function GET() {
  const items = await listPublishedReports();
  return NextResponse.json({ items });
}

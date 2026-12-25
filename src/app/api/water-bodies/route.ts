import { NextResponse } from "next/server";
import { listWaterBodies } from "@/backend/services/waterBodies";

/** GET /api/water-bodies — Returns monitored water bodies with latest sensor & satellite summaries. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const items = await listWaterBodies({
    q: searchParams.get("q") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    source: searchParams.get("source") ?? undefined,
  });
  return NextResponse.json({ items });
}

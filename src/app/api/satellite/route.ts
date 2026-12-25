import { NextResponse } from "next/server";
import { listSatellitePasses } from "@/backend/services/satellite";

/** GET /api/satellite — Lists synced Sentinel-2 passes and NDWI/NDTI/NDCI index summaries. */
export async function GET() {
  const passes = await listSatellitePasses();
  return NextResponse.json({ passes });
}

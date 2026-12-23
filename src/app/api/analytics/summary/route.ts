import { NextResponse } from "next/server";
import { getSiteAnalyticsSummary } from "@/backend/services/analytics";

/** GET /api/analytics/summary — Returns aggregated 30-day and live session metrics. */
export async function GET() {
  return NextResponse.json(getSiteAnalyticsSummary());
}

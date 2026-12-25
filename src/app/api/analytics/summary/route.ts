import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { getSiteAnalyticsSummary } from "@/backend/services/analytics";

/** GET /api/analytics/summary?range=30d — Returns live Supabase analytics metrics and time-bucketed series (Admin only). */
export async function GET(req: Request) {
  const guard = await requireRole(["Admin"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") ?? "30 d";
  const summary = await getSiteAnalyticsSummary(range);
  return NextResponse.json(summary);
}

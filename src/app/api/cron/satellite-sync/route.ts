import { NextResponse } from "next/server";
import { getAuthContext } from "@/backend/auth/session";
import { syncSentinel2Scenes } from "@/backend/services/sentinelSync";

/**
 * POST /api/cron/satellite-sync
 * Syncs latest Sentinel-2 scenes (NDWI, NDTI, NDCI, True Color) from CDSE.
 * Authorized via either `Authorization: Bearer <CRON_SECRET>` or an Admin session.
 */
export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  let actorLabel = "GitHub Cron";
  if (!isCron) {
    const auth = await getAuthContext();
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (auth.role !== "Admin") {
      return NextResponse.json({ error: "Admin role required" }, { status: 403 });
    }
    actorLabel = auth.email || "Admin";
  }

  try {
    const result = await syncSentinel2Scenes(actorLabel);
    return NextResponse.json(result, { status: result.status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sentinel-2 sync failed." },
      { status: 500 }
    );
  }
}

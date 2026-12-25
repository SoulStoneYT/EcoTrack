import { NextResponse } from "next/server";
import { getAuthContext } from "@/backend/auth/session";
import {
  syncSentinel2Scenes,
  type SatelliteZoomPreset,
} from "@/backend/services/sentinelSync";

const VALID_ZOOMS = new Set<SatelliteZoomPreset>([
  "auto",
  "tight",
  "normal",
  "wide",
  "basin",
]);

/**
 * POST /api/cron/satellite-sync
 * Syncs latest Sentinel-2 scenes (NDWI, NDTI, NDCI, True Color) from CDSE.
 * Optional JSON body: `{ waterBodyId?: string, zoom?: "auto" | "tight" | "normal" | "wide" | "basin" }`.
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

  let waterBodyId: string | undefined;
  let zoom: SatelliteZoomPreset = "auto";
  try {
    const body = (await req.json()) as {
      waterBodyId?: string;
      zoom?: string;
    };
    if (typeof body?.waterBodyId === "string" && body.waterBodyId.trim()) {
      waterBodyId = body.waterBodyId.trim();
    }
    if (typeof body?.zoom === "string" && VALID_ZOOMS.has(body.zoom as SatelliteZoomPreset)) {
      zoom = body.zoom as SatelliteZoomPreset;
    }
  } catch {
    // Empty body is valid for syncing all water bodies with smart auto framing
  }

  try {
    const result = await syncSentinel2Scenes(actorLabel, { waterBodyId, zoom });
    return NextResponse.json(result, { status: result.status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sentinel-2 sync failed." },
      { status: 500 }
    );
  }
}

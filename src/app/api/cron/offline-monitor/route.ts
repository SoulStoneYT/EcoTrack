import { NextResponse } from "next/server";
import { runOfflineNodeMonitor } from "@/backend/services/ingestion";

/**
 * POST /api/cron/offline-monitor
 * Intended for GitHub Actions cron (every 30 min).
 * Requires `Authorization: Bearer <CRON_SECRET>`.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runOfflineNodeMonitor();
    return NextResponse.json(result, { status: result.ok ? 200 : 500 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Monitor failed." },
      { status: 503 }
    );
  }
}

import { NextResponse } from "next/server";
import { getAuthContext } from "@/backend/auth/session";
import { generateMonthlyReportDrafts } from "@/backend/services/genai";

/**
 * POST /api/cron/monthly-reports
 * Generates AI-assisted monthly water quality report drafts grounded in 30-day
 * database stats and queues them in `/admin/queues` (`pending` review).
 * Authorized via either `Authorization: Bearer <CRON_SECRET>` or an Admin session.
 */
export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  let actorLabel = "Monthly GenAI Cron";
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
    let waterBodyId: string | undefined;
    try {
      const body = (await req.json()) as { waterBodyId?: string };
      if (typeof body?.waterBodyId === "string" && body.waterBodyId.trim()) {
        waterBodyId = body.waterBodyId.trim();
      }
    } catch {
      // Empty body is valid for full monthly batch
    }

    const result = await generateMonthlyReportDrafts({
      waterBodyId,
      actorLabel,
    });
    return NextResponse.json(result, { status: result.status });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Monthly report draft generation failed.",
      },
      { status: 500 }
    );
  }
}

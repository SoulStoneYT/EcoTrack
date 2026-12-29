import { NextResponse } from "next/server";
import { getAuthContext, verifyCronSecret } from "@/backend/auth/session";
import { sendDailyDigestEmails } from "@/backend/services/notifications";

/**
 * POST /api/cron/daily-digest
 * Sends one 24-hour alert digest email per follower opted into `digest_frequency = 'daily'`.
 * Authorized via either `Authorization: Bearer <CRON_SECRET>` or an Admin session.
 */
export async function POST(req: Request) {
  const isCron = verifyCronSecret(req.headers.get("authorization"));

  let actorLabel = "Daily Digest Cron";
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
    const result = await sendDailyDigestEmails(actorLabel);
    return NextResponse.json(result, { status: result.status });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Daily digest dispatch failed.",
      },
      { status: 500 }
    );
  }
}

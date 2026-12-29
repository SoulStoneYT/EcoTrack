import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";
import {
  broadcastTelegramCustomMessage,
  getAppBaseUrl,
} from "@/backend/services/telegram";

const VALID_DECISIONS = new Set(["approved", "flagged", "dismissed"]);

/** POST /api/admin/queues/decision — Persists Approve / Flag / Dismiss decisions with audit logging. */
export async function POST(req: Request) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      sourceType?: "alert" | "report" | "community";
      sourceId?: string;
      decision?: "approved" | "flagged" | "dismissed";
      label?: string;
      postToTelegram?: boolean;
      telegramNotes?: string;
    };

    if (!body.sourceType || !body.sourceId || !body.decision) {
      return NextResponse.json({ error: "Missing decision fields." }, { status: 400 });
    }
    if (!VALID_DECISIONS.has(body.decision)) {
      return NextResponse.json(
        { error: "Decision must be approved, flagged, or dismissed." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    let tgWaterBodyName: string | undefined;
    let tgWaterBodySlug: string | undefined;
    let tgCustomUrl: string | undefined;
    let tgCustomUrlLabel: string | undefined;

    if (body.sourceType === "alert") {
      const { data: alertRow, error } = await supabase
        .from("alerts")
        .update({ review_status: body.decision, unread: false })
        .eq("id", body.sourceId)
        .select("water_body_id, severity")
        .maybeSingle();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      if (body.postToTelegram && alertRow?.water_body_id) {
        const { data: wb } = await supabase
          .from("water_bodies")
          .select("name, slug")
          .eq("id", alertRow.water_body_id)
          .maybeSingle();
        tgWaterBodyName = wb?.name;
        tgWaterBodySlug = wb?.slug;
      }
    } else if (body.sourceType === "report") {
      const nextStatus =
        body.decision === "approved"
          ? "published"
          : body.decision === "dismissed"
            ? "rejected"
            : "pending";
      const patch: Record<string, unknown> = { review_status: nextStatus };
      if (nextStatus === "published") {
        patch.published_at = new Date().toISOString();
      }
      const { data: repRow, error } = await supabase
        .from("reports")
        .update(patch)
        .eq("id", body.sourceId)
        .select("slug, water_body_id")
        .maybeSingle();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      if (body.postToTelegram && repRow) {
        const baseUrl = getAppBaseUrl();
        if (baseUrl && repRow.slug) {
          tgCustomUrl = `${baseUrl}/reports/${encodeURIComponent(repRow.slug)}`;
          tgCustomUrlLabel = "Read published report on EcoTrack";
        }
        if (repRow.water_body_id) {
          const { data: wb } = await supabase
            .from("water_bodies")
            .select("name, slug")
            .eq("id", repRow.water_body_id)
            .maybeSingle();
          tgWaterBodyName = wb?.name;
          tgWaterBodySlug = wb?.slug;
        }
      }
    } else if (body.sourceType === "community") {
      const communityId = Number(body.sourceId);
      if (!Number.isSafeInteger(communityId) || communityId <= 0) {
        return NextResponse.json(
          { error: "Invalid community report ID." },
          { status: 400 }
        );
      }
      const { data: commRow, error } = await supabase
        .from("community_reports")
        .update({
          status: body.decision,
          reviewed_by: gate.auth.userId,
        })
        .eq("id", communityId)
        .select("water_body_id, location_label")
        .maybeSingle();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      if (body.postToTelegram && commRow) {
        if (commRow.water_body_id) {
          const { data: wb } = await supabase
            .from("water_bodies")
            .select("name, slug")
            .eq("id", commRow.water_body_id)
            .maybeSingle();
          tgWaterBodyName = wb?.name ?? commRow.location_label;
          tgWaterBodySlug = wb?.slug;
        } else {
          tgWaterBodyName = commRow.location_label;
        }
      }
    } else {
      return NextResponse.json(
        { error: "Unsupported queue item type." },
        { status: 400 }
      );
    }

    await supabase.from("audit_events").insert({
      event: `Queue ${body.decision}: ${body.label ?? body.sourceId}`,
      target: body.sourceId,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity:
        body.decision === "approved"
          ? "good"
          : body.decision === "flagged"
            ? "warning"
            : "info",
    });

    let telegramSent = false;
    let telegramError: string | undefined;

    if (body.postToTelegram && body.decision === "approved") {
      const category =
        body.sourceType === "report"
          ? "update"
          : "advisory";
      const title = (body.label ?? body.sourceId).slice(0, 120);
      const summaryBody =
        body.telegramNotes?.trim() ||
        (body.sourceType === "report"
          ? "A new water-quality report has been verified and published on EcoTrack."
          : body.sourceType === "community"
            ? "A community observation has been reviewed and verified by EcoTrack administrators."
            : "This water-quality alert has been reviewed and confirmed by EcoTrack administrators.");

      const tg = await broadcastTelegramCustomMessage({
        target: "public",
        category,
        title,
        body: summaryBody.slice(0, 2000),
        waterBodyName: tgWaterBodyName,
        waterBodySlug: tgWaterBodySlug,
        customUrl: tgCustomUrl,
        customUrlLabel: tgCustomUrlLabel,
      });

      telegramSent = tg.ok;
      if (!tg.ok && !tg.skipped) {
        telegramError = tg.error;
      }

      if (tg.ok) {
        await supabase.from("audit_events").insert({
          event: `Telegram broadcast sent [${category.toUpperCase()}]: ${title}`,
          target: tg.messageId ? `telegram-public:${tg.messageId}` : "telegram-public",
          actor: gate.auth.email || "Admin",
          actor_id: gate.auth.userId,
          severity: category === "advisory" ? "warning" : "info",
        });
      }
    }

    return NextResponse.json({
      ok: true,
      decision: body.decision,
      telegramSent,
      ...(telegramError ? { telegramError } : {}),
    });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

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
    };

    if (!body.sourceType || !body.sourceId || !body.decision) {
      return NextResponse.json({ error: "Missing decision fields." }, { status: 400 });
    }

    const supabase = await createClient();

    if (body.sourceType === "alert") {
      const { error } = await supabase
        .from("alerts")
        .update({ review_status: body.decision, unread: false })
        .eq("id", body.sourceId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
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
      const { error } = await supabase
        .from("reports")
        .update(patch)
        .eq("id", body.sourceId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    } else if (body.sourceType === "community") {
      const { error } = await supabase
        .from("community_reports")
        .update({
          status: body.decision,
          reviewed_by: gate.auth.userId,
        })
        .eq("id", Number(body.sourceId));
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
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

    return NextResponse.json({ ok: true, decision: body.decision });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

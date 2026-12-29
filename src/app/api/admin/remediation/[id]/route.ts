import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";
import { notifyFollowersOnPlanApproval } from "@/backend/services/notifications";

/** POST /api/admin/remediation/[id] — Approves or assigns a remediation plan, notifies followers on approval, and logs an audit event. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const { id } = await params;
  try {
    const body = (await req.json()) as { action?: "approve" | "assign" };
    if (body.action !== "approve" && body.action !== "assign") {
      return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    }

    const nextStatus = body.action === "approve" ? "approved" : "assigned";
    const patch: Record<string, unknown> = { status: nextStatus };
    if (body.action === "approve") {
      patch.approved_by = gate.auth.userId;
      patch.approved_at = new Date().toISOString();
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("remediation_plans")
      .update(patch)
      .eq("id", id)
      .select("id, status, water_body_id, steps")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Remediation plan not found" },
        { status: 404 }
      );
    }

    await supabase.from("audit_events").insert({
      event:
        body.action === "approve"
          ? "Remediation plan approved"
          : "Remediation plan assigned to Field Technician",
      target: id,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity: body.action === "approve" ? "good" : "info",
    });

    let notifiedCount = 0;
    let emailsSent = 0;
    let telegramSent = false;

    if (body.action === "approve" && data.water_body_id) {
      const { data: wb } = await supabase
        .from("water_bodies")
        .select("name, slug")
        .eq("id", data.water_body_id)
        .maybeSingle();

      const stepsSummary = Array.isArray(data.steps)
        ? (data.steps as Array<{ step?: number; action?: string; priority?: string }>)
            .slice(0, 3)
            .map((s) => `${s.step ?? ""}. [${s.priority ?? "24h"}] ${s.action ?? ""}`)
            .join("\n")
        : "";

      const notif = await notifyFollowersOnPlanApproval({
        waterBodyId: data.water_body_id,
        waterBodyName: wb?.name ?? data.water_body_id,
        waterBodySlug: wb?.slug,
        planId: data.id,
        summary: stepsSummary,
      });
      notifiedCount = notif.notifiedCount;
      emailsSent = notif.emailsSent;
      telegramSent = notif.telegramSent;
    }

    return NextResponse.json({
      ok: true,
      plan: { id: data.id, status: data.status },
      notifiedCount,
      emailsSent,
      telegramSent,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

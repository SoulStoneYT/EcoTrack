import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

/** POST /api/maintenance — Technician/Admin logs calibration checks and optional GPS updates. */
export async function POST(req: Request) {
  const gate = await requireRole(["Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      nodeId?: string;
      checks?: string[];
      gpsLat?: number | null;
      gpsLng?: number | null;
      notes?: string;
    };

    const nodeId = body.nodeId?.trim();
    if (!nodeId) {
      return NextResponse.json({ error: "nodeId is required" }, { status: 400 });
    }

    const checks = Array.isArray(body.checks)
      ? body.checks.filter((c) => typeof c === "string").slice(0, 20)
      : [];

    const nowIso = new Date().toISOString();
    const supabase = await createClient();

    const { data: log, error } = await supabase
      .from("maintenance_logs")
      .insert({
        node_id: nodeId,
        technician_id: gate.auth.userId,
        checks,
        gps_lat: typeof body.gpsLat === "number" && Number.isFinite(body.gpsLat) ? body.gpsLat : null,
        gps_lng: typeof body.gpsLng === "number" && Number.isFinite(body.gpsLng) ? body.gpsLng : null,
        notes: (body.notes ?? "").trim().slice(0, 1000),
      })
      .select("id, node_id, checks, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const nodePatch: Record<string, unknown> = {
      calibrated_at: nowIso,
      updated_at: nowIso,
    };
    if (typeof body.gpsLat === "number" && Number.isFinite(body.gpsLat)) {
      nodePatch.lat = body.gpsLat;
    }
    if (typeof body.gpsLng === "number" && Number.isFinite(body.gpsLng)) {
      nodePatch.lng = body.gpsLng;
    }

    await supabase.from("esp32_nodes").update(nodePatch).eq("id", nodeId);

    await supabase.from("audit_events").insert({
      event: `Calibration logged (${checks.length} checks)`,
      target: nodeId,
      actor: gate.auth.email || gate.auth.role,
      actor_id: gate.auth.userId,
      severity: "good",
    });

    return NextResponse.json({ ok: true, log }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}

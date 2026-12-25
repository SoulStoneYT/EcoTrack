import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

const VALID_INTERVALS = new Set(["30s", "1m", "5m", "15m", "30m"]);

/** PATCH /api/admin/nodes/[id]/config — Saves remote GPS, sampling interval, and active probes. */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const { id } = await params;

  try {
    const body = (await req.json()) as {
      lat?: number;
      lng?: number;
      samplingInterval?: string;
      activeProbes?: { temperature?: boolean; tds?: boolean; turbidity?: boolean };
    };

    const lat = Number(body.lat);
    const lng = Number(body.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json({ error: "Valid lat and lng are required." }, { status: 400 });
    }
    if (!body.samplingInterval || !VALID_INTERVALS.has(body.samplingInterval)) {
      return NextResponse.json({ error: "Invalid samplingInterval." }, { status: 400 });
    }

    const activeProbes = {
      temperature: Boolean(body.activeProbes?.temperature),
      tds: Boolean(body.activeProbes?.tds),
      turbidity: Boolean(body.activeProbes?.turbidity),
    };

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("esp32_nodes")
      .update({
        lat,
        lng,
        sampling_interval: body.samplingInterval,
        active_probes: activeProbes,
        config_pending_sync: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, lat, lng, sampling_interval, active_probes, config_pending_sync")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Node not found" },
        { status: 404 }
      );
    }

    await supabase.from("audit_events").insert({
      event: `Node config queued (${body.samplingInterval})`,
      target: id,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity: "info",
    });

    return NextResponse.json({ ok: true, node: data });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

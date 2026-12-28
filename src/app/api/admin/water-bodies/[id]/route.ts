import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

/** PATCH /api/admin/water-bodies/[id] — Updates metadata, coordinates, data mode, and CPCB/WHO limits. */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const { id } = await params;
  try {
    const body = (await req.json()) as {
      name?: string;
      type?: "Lake" | "Reservoir" | "River" | "Pond";
      location?: string;
      sourceType?: "IoT + Satellite" | "IoT sensor" | "Satellite only";
      dataMode?: "hardware" | "simulated" | "satellite";
      lat?: number;
      lng?: number;
      tdsMaxPpm?: number;
      turbidityMaxNtu?: number;
      tempMaxC?: number;
    };

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim();
    if (typeof body.location === "string" && body.location.trim()) {
      patch.location = body.location.trim();
    }
    if (body.type) patch.type = body.type;
    if (body.sourceType) patch.source_type = body.sourceType;
    if (body.dataMode) patch.data_mode = body.dataMode;
    if (Number.isFinite(Number(body.lat))) patch.lat = Number(body.lat);
    if (Number.isFinite(Number(body.lng))) patch.lng = Number(body.lng);
    if (Number.isFinite(Number(body.tdsMaxPpm)) && Number(body.tdsMaxPpm) > 0) {
      patch.tds_max_ppm = Number(body.tdsMaxPpm);
    }
    if (Number.isFinite(Number(body.turbidityMaxNtu)) && Number(body.turbidityMaxNtu) > 0) {
      patch.turbidity_max_ntu = Number(body.turbidityMaxNtu);
    }
    if (Number.isFinite(Number(body.tempMaxC)) && Number(body.tempMaxC) > 0) {
      patch.temp_max_c = Number(body.tempMaxC);
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("water_bodies")
      .update(patch)
      .eq("id", id)
      .select("id, slug, name, location, source_type, data_mode, lat, lng")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Water body not found." },
        { status: error ? 400 : 404 }
      );
    }

    await supabase.from("audit_events").insert({
      event: `Water body updated (${data.name})`,
      target: id,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity: "info",
    });

    return NextResponse.json({ ok: true, waterBody: data });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

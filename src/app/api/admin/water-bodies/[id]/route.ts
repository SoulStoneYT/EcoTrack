import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

function parseCoord(raw: unknown, min: number, max: number): number | null | "invalid" {
  if (raw === undefined) return null;
  if (typeof raw !== "number" && typeof raw !== "string") return "invalid";
  if (typeof raw === "string" && raw.trim() === "") return "invalid";
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) return "invalid";
  return n;
}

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
      lat?: unknown;
      lng?: unknown;
      tdsMaxPpm?: unknown;
      turbidityMaxNtu?: unknown;
      tempMaxC?: unknown;
    };

    const parsedLat = parseCoord(body.lat, -90, 90);
    if (parsedLat === "invalid") {
      return NextResponse.json(
        { error: "lat must be a valid number between -90 and 90." },
        { status: 400 }
      );
    }
    const parsedLng = parseCoord(body.lng, -180, 180);
    if (parsedLng === "invalid") {
      return NextResponse.json(
        { error: "lng must be a valid number between -180 and 180." },
        { status: 400 }
      );
    }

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
    if (parsedLat !== null) patch.lat = parsedLat;
    if (parsedLng !== null) patch.lng = parsedLng;
    if (typeof body.tdsMaxPpm === "number" && Number.isFinite(body.tdsMaxPpm) && body.tdsMaxPpm > 0) {
      patch.tds_max_ppm = body.tdsMaxPpm;
    }
    if (typeof body.turbidityMaxNtu === "number" && Number.isFinite(body.turbidityMaxNtu) && body.turbidityMaxNtu > 0) {
      patch.turbidity_max_ntu = body.turbidityMaxNtu;
    }
    if (typeof body.tempMaxC === "number" && Number.isFinite(body.tempMaxC) && body.tempMaxC > 0) {
      patch.temp_max_c = body.tempMaxC;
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

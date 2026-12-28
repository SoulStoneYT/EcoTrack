import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createAdminClient } from "@/backend/supabase/admin";

/**
 * POST /api/admin/nodes
 * Registers a new ESP32 node and generates a one-time HMAC-SHA256 secret
 * stored safely in `private.device_secrets`.
 */
export async function POST(req: Request) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      id?: string;
      waterBodyId?: string | null;
      lat?: number;
      lng?: number;
      samplingInterval?: "30s" | "1m" | "5m" | "15m" | "30m";
    };

    const id = body.id?.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    if (!id || id.length < 4) {
      return NextResponse.json(
        { error: "Node ID must be at least 4 characters (letters, numbers, hyphens)." },
        { status: 400 }
      );
    }

    const lat = Number.isFinite(Number(body.lat)) ? Number(body.lat) : 19.1268;
    const lng = Number.isFinite(Number(body.lng)) ? Number(body.lng) : 72.9056;
    const interval = body.samplingInterval ?? "5m";
    const hmacSecret = crypto.randomBytes(24).toString("hex");

    const supabase = createAdminClient();
    const { data: node, error } = await supabase
      .from("esp32_nodes")
      .insert({
        id,
        water_body_id: body.waterBodyId || null,
        status: "offline",
        rssi_dbm: -99,
        battery_volts: 0,
        buffered_queue: 0,
        firmware_version: "v2.0.0",
        lat,
        lng,
        sampling_interval: interval,
        active_probes: { temperature: true, tds: true, turbidity: true },
      })
      .select("id, water_body_id, lat, lng, sampling_interval")
      .single();

    if (error || !node) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to register node." },
        { status: 400 }
      );
    }

    await supabase
      .schema("private")
      .from("device_secrets")
      .upsert(
        {
          node_id: id,
          hmac_secret: hmacSecret,
          rotated_at: new Date().toISOString(),
        },
        { onConflict: "node_id" }
      );

    await supabase.from("audit_events").insert({
      event: `Registered ESP32 node (${id})`,
      target: id,
      actor: gate.auth.email || "Admin",
      actor_id: gate.auth.userId,
      severity: "good",
    });

    return NextResponse.json({ ok: true, node, hmacSecret }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

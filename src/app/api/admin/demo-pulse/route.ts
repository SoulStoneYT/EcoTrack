import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import {
  getDeviceSecret,
  processTelemetryBatch,
} from "@/backend/services/ingestion";

type DemoAction = "normal" | "dumping" | "recover" | "bad-sig";

function buildDemoPacket(nodeId: string, action: DemoAction) {
  const t = Date.now() / 1000;
  const wave = Math.sin(t / 12);
  const noise = () => Math.random() - 0.5;

  if (action === "dumping") {
    return {
      node_id: nodeId,
      tds_ppm: Number((745 + noise() * 40).toFixed(1)),
      turbidity_ntu: Number((15.2 + noise() * 2.0).toFixed(2)),
      temp_c: Number((29.8 + noise() * 0.6).toFixed(2)),
      rssi_dbm: -62,
      battery_v: 3.94,
      fw: "v2.0.0-demo",
      buffered_queue: 0,
      is_buffered: false,
      is_live: false,
      ts: new Date().toISOString(),
    };
  }

  if (action === "recover") {
    return {
      node_id: nodeId,
      tds_ppm: Number((285 + noise() * 14).toFixed(1)),
      turbidity_ntu: Number((2.6 + noise() * 0.3).toFixed(2)),
      temp_c: Number((25.6 + noise() * 0.3).toFixed(2)),
      rssi_dbm: -61,
      battery_v: 3.95,
      fw: "v2.0.0-demo",
      buffered_queue: 0,
      is_buffered: false,
      is_live: false,
      ts: new Date().toISOString(),
    };
  }

  // Smooth realistic diurnal wave for 1s live pulse charts
  return {
    node_id: nodeId,
    tds_ppm: Number((318 + wave * 24 + noise() * 6).toFixed(1)),
    turbidity_ntu: Number((3.5 + Math.cos(t / 15) * 0.5 + noise() * 0.15).toFixed(2)),
    temp_c: Number((26.2 + Math.sin(t / 30) * 0.4 + noise() * 0.1).toFixed(2)),
    rssi_dbm: -63 + Math.round(noise() * 4),
    battery_v: 3.92,
    fw: "v2.0.0-demo",
    buffered_queue: 0,
    is_buffered: false,
    is_live: true,
    ts: new Date().toISOString(),
  };
}

/**
 * POST /api/admin/demo-pulse
 * Admin-only Viva Demo Control endpoint that signs and routes a realistic packet
 * through the exact production `processTelemetryBatch()` pipeline (no secrets exposed to browser).
 */
export async function POST(req: Request) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  try {
    const body = (await req.json()) as {
      nodeId?: string;
      action?: DemoAction;
    };
    const nodeId =
      typeof body.nodeId === "string" && body.nodeId.trim()
        ? body.nodeId.trim()
        : "esp32-powai-n02";
    const action: DemoAction =
      body.action === "dumping" ||
      body.action === "recover" ||
      body.action === "bad-sig"
        ? body.action
        : "normal";

    const packet = buildDemoPacket(nodeId, action);
    const rawBody = JSON.stringify([packet]);

    let signature: string | null = null;
    if (action === "bad-sig") {
      signature = "deadbeefinvalid";
    } else {
      const secret = await getDeviceSecret(nodeId);
      if (!secret) {
        return NextResponse.json(
          { error: "No HMAC secret configured (set INGEST_SHARED_SECRET in .env.local)." },
          { status: 503 }
        );
      }
      signature = crypto
        .createHmac("sha256", secret)
        .update(rawBody, "utf8")
        .digest("hex");
    }

    const result = await processTelemetryBatch([packet], rawBody, signature);
    return NextResponse.json(
      { ...result, action, packet },
      { status: result.status }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Demo pulse failed." },
      { status: 500 }
    );
  }
}

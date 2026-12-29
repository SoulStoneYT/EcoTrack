import crypto from "crypto";
import { createAdminClient } from "@/backend/supabase/admin";
import { detectAnomaly, predictWqi } from "@/backend/services/ml";
import {
  evaluateCompliance,
  persistComplianceChecks,
} from "@/backend/services/standards";
import { persistRemediationPlan } from "@/backend/services/genai";
import {
  notifyChannelOnRecovery,
  notifyFollowersOnAlert,
} from "@/backend/services/notifications";
import { notifyTelegramOps } from "@/backend/services/telegram";
import { broadcastLiveReading } from "@/backend/services/liveBroadcast";

// Throttles steady 1-second live packets to 1 DB write / 5 seconds per node (breaches always persist immediately).
const LIVE_PERSIST_INTERVAL_MS = 5000;
const lastPersistedByNode = new Map<string, number>();

export interface TelemetryPacket {
  node_id: string;
  water_body?: string;
  tds_ppm: number;
  turbidity_ntu: number;
  temp_c: number;
  rssi_dbm?: number;
  battery_v?: number;
  fw?: string;
  buffered_queue?: number;
  is_buffered?: boolean;
  is_live?: boolean;
  ts: string;
}

export interface PacketValidationResult {
  valid: boolean;
  error?: string;
  normalized?: TelemetryPacket;
}

/** Validates physical sensor bounds and timestamp format for an ESP32 telemetry packet. */
export function validateTelemetryPacket(raw: unknown): PacketValidationResult {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Packet must be a JSON object." };
  }
  const p = raw as Record<string, unknown>;
  const nodeId = typeof p.node_id === "string" ? p.node_id.trim() : "";
  if (!nodeId) return { valid: false, error: "Missing node_id." };

  const tds = Number(p.tds_ppm);
  const turb = Number(p.turbidity_ntu);
  const temp = Number(p.temp_c);
  if (!Number.isFinite(tds) || tds < 0 || tds > 5000) {
    return { valid: false, error: "tds_ppm out of physical range (0–5000)." };
  }
  if (!Number.isFinite(turb) || turb < 0 || turb > 3000) {
    return { valid: false, error: "turbidity_ntu out of physical range (0–3000)." };
  }
  if (!Number.isFinite(temp) || temp < -5 || temp > 60) {
    return { valid: false, error: "temp_c out of physical range (-5–60)." };
  }

  const tsStr = typeof p.ts === "string" ? p.ts : "";
  const tsDate = new Date(tsStr);
  if (!tsStr || Number.isNaN(tsDate.getTime())) {
    return { valid: false, error: "Invalid ISO-8601 timestamp (ts)." };
  }

  return {
    valid: true,
    normalized: {
      node_id: nodeId,
      water_body: typeof p.water_body === "string" ? p.water_body : undefined,
      tds_ppm: tds,
      turbidity_ntu: turb,
      temp_c: temp,
      rssi_dbm: Number.isFinite(Number(p.rssi_dbm)) ? Math.round(Number(p.rssi_dbm)) : undefined,
      battery_v: Number.isFinite(Number(p.battery_v)) ? Number(p.battery_v) : undefined,
      fw: typeof p.fw === "string" ? p.fw : undefined,
      buffered_queue: Number.isFinite(Number(p.buffered_queue))
        ? Math.max(0, Math.round(Number(p.buffered_queue)))
        : 0,
      is_buffered: Boolean(p.is_buffered),
      is_live: Boolean(p.is_live),
      ts: tsDate.toISOString(),
    },
  };
}

/** Constant-time HMAC-SHA256 verification against a raw request body string. */
export function verifyHmacSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  const provided = signatureHeader.trim().replace(/^sha256=/i, "");
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Resolves the HMAC secret for a node: checks `INGEST_SHARED_SECRET` first (handy for
 * local simulator testing), then looks up per-device secret in `private.device_secrets`.
 */
export async function getDeviceSecret(nodeId: string): Promise<string | null> {
  if (process.env.INGEST_SHARED_SECRET) {
    return process.env.INGEST_SHARED_SECRET;
  }

  try {
    const supabase = createAdminClient();
    const { data } = await supabase
      .schema("private")
      .from("device_secrets")
      .select("hmac_secret")
      .eq("node_id", nodeId)
      .maybeSingle();
    return data?.hmac_secret ?? null;
  } catch {
    return null;
  }
}

export async function processTelemetryBatch(
  packets: unknown[],
  rawBody: string,
  signatureHeader: string | null
) {
  const supabase = createAdminClient();
  const usingSharedSecret = Boolean(process.env.INGEST_SHARED_SECRET);
  const firstNodeId =
    packets[0] && typeof packets[0] === "object"
      ? String((packets[0] as Record<string, unknown>).node_id ?? "").trim()
      : "";

  const secret = firstNodeId ? await getDeviceSecret(firstNodeId) : null;
  const hmacVerified = secret
    ? verifyHmacSignature(rawBody, signatureHeader, secret)
    : false;

  if (!hmacVerified) {
    await supabase.from("ingestion_logs").insert({
      node_id: firstNodeId || null,
      status: "rejected",
      hmac_verified: false,
      error_reason: secret
        ? "Invalid X-Signature HMAC-SHA256."
        : "No HMAC secret configured for this node.",
      payload: packets.length === 1 ? packets[0] : packets,
    });

    return {
      ok: false as const,
      status: 401,
      error: secret
        ? "Invalid HMAC signature."
        : "Device secret not configured.",
    };
  }

  let accepted = 0;
  let rejected = 0;
  let pendingConfig: Record<string, unknown> | null = null;
  const errors: string[] = [];

  for (const raw of packets) {
    const check = validateTelemetryPacket(raw);
    if (!check.valid || !check.normalized) {
      rejected += 1;
      errors.push(check.error ?? "Invalid packet");
      await supabase.from("ingestion_logs").insert({
        node_id:
          raw && typeof raw === "object"
            ? String((raw as Record<string, unknown>).node_id ?? "") || null
            : null,
        status: "rejected",
        hmac_verified: true,
        error_reason: check.error ?? "Schema validation failed.",
        payload: raw,
      });
      continue;
    }

    const pkt = check.normalized;
    if (!usingSharedSecret && pkt.node_id !== firstNodeId) {
      rejected += 1;
      errors.push(
        `Batch node_id mismatch: ${pkt.node_id} does not match signed node ${firstNodeId}.`
      );
      await supabase.from("ingestion_logs").insert({
        node_id: pkt.node_id,
        status: "rejected",
        hmac_verified: false,
        error_reason: "Per-device batch contained a mismatched node_id.",
        payload: pkt,
      });
      continue;
    }
    const { data: node } = await supabase
      .from("esp32_nodes")
      .select(
        "id, water_body_id, status, lat, lng, sampling_interval, active_probes, config_pending_sync, last_seen"
      )
      .eq("id", pkt.node_id)
      .maybeSingle();

    if (!node || !node.water_body_id) {
      rejected += 1;
      errors.push(`Unknown or unassigned node_id: ${pkt.node_id}`);
      await supabase.from("ingestion_logs").insert({
        node_id: pkt.node_id,
        status: "rejected",
        hmac_verified: true,
        error_reason: "Unknown or unassigned node_id.",
        payload: pkt,
      });
      continue;
    }

    const isBuffered = pkt.is_buffered || packets.length > 1;
    const { data: wb } = await supabase
      .from("water_bodies")
      .select("id, slug, name, status, tds_max_ppm, turbidity_max_ntu, temp_max_c")
      .eq("id", node.water_body_id)
      .maybeSingle();

    const currentPoint = {
      tds_ppm: pkt.tds_ppm,
      turbidity_ntu: pkt.turbidity_ntu,
      temp_c: pkt.temp_c,
    };
    const compliance = wb ? evaluateCompliance(currentPoint, wb) : null;

    // Fast-path: broadcast EVERY valid packet immediately to Live (1s) subscribers.
    // Awaited so serverless runtimes (Vercel) never abort the HTTP broadcast before delivery.
    if (wb) {
      await broadcastLiveReading({
        waterBodySlug: wb.slug,
        nodeId: node.id,
        recordedAt: pkt.ts,
        tds: pkt.tds_ppm,
        turbidity: pkt.turbidity_ntu,
        temperature: pkt.temp_c,
        status: compliance?.hasBreach ? "warning" : "good",
      });
    }

    // Throttle steady 1s live frames to avoid exhausting Supabase free-tier DB storage.
    // Always persist immediately for normal packets, buffered batches, or any CPCB/WHO breach.
    const nowMs = Date.now();
    const lastPersist = lastPersistedByNode.get(node.id) ?? 0;
    const shouldPersist =
      !pkt.is_live ||
      isBuffered ||
      Boolean(compliance?.hasBreach) ||
      nowMs - lastPersist >= LIVE_PERSIST_INTERVAL_MS;

    if (!shouldPersist) {
      accepted += 1;
      continue;
    }
    lastPersistedByNode.set(node.id, nowMs);

    // Fetch baseline history BEFORE inserting the current reading so an anomalous
    // spike cannot contaminate its own Isolation Forest training window.
    const { data: preInsertHistRows } = wb && compliance
      ? await supabase
          .from("sensor_readings")
          .select("tds_ppm, turbidity_ntu, temp_c")
          .eq("water_body_id", wb.id)
          .eq("is_valid", true)
          .order("recorded_at", { ascending: false })
          .limit(60)
      : { data: null };

    await supabase.from("sensor_readings").insert({
      node_id: node.id,
      water_body_id: node.water_body_id,
      tds_ppm: pkt.tds_ppm,
      turbidity_ntu: pkt.turbidity_ntu,
      temp_c: pkt.temp_c,
      rssi_dbm: pkt.rssi_dbm ?? null,
      battery_v: pkt.battery_v ?? null,
      is_buffered: isBuffered,
      calibration_status: "Calibrated",
      is_valid: true,
      recorded_at: pkt.ts,
    });

    await supabase.from("ingestion_logs").insert({
      node_id: node.id,
      status: isBuffered ? "buffered" : "valid",
      hmac_verified: true,
      payload: pkt,
    });

    // Update node heartbeat + clear pending config after piggybacking it once
    const nodeUpdate: Record<string, unknown> = {
      status: "good",
      last_seen: new Date().toISOString(),
      buffered_queue: pkt.buffered_queue ?? 0,
      updated_at: new Date().toISOString(),
    };
    if (pkt.rssi_dbm !== undefined) nodeUpdate.rssi_dbm = pkt.rssi_dbm;
    if (pkt.battery_v !== undefined) nodeUpdate.battery_volts = pkt.battery_v;
    if (pkt.fw) nodeUpdate.firmware_version = pkt.fw;

    if (node.config_pending_sync) {
      pendingConfig = {
        lat: node.lat,
        lng: node.lng,
        samplingInterval: node.sampling_interval,
        activeProbes: node.active_probes,
      };
      nodeUpdate.config_pending_sync = false;
    }

    await supabase.from("esp32_nodes").update(nodeUpdate).eq("id", node.id);

    // Log a real recovery alert when an offline node comes back online
    if (node.status === "offline") {
      const recoveryBody = isBuffered
        ? `Node came back online and flushed buffered telemetry.`
        : `Node resumed live telemetry transmission.`;
      await Promise.all([
        supabase.from("alerts").insert({
          id: `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          water_body_id: node.water_body_id,
          node_id: node.id,
          severity: "info",
          category: "recovery",
          title: `${node.id} reconnected`,
          body: recoveryBody,
          unread: false,
          review_status: "approved",
        }),
        notifyTelegramOps({
          title: `Node reconnected: ${node.id}`,
          lines: [recoveryBody],
          disableNotification: true,
        }),
      ]);
    }

    // Stage 6 & 7: Tier-1 ML (WQI + Isolation Forest) + Deterministic CPCB/WHO + Tier-2 GenAI
    if (wb && compliance) {
      const historyPoints = (preInsertHistRows ?? []).map((r) => ({
        tds_ppm: Number(r.tds_ppm),
        turbidity_ntu: Number(r.turbidity_ntu),
        temp_c: Number(r.temp_c),
      }));

      const [wqiRes, anomalyRes] = await Promise.all([
        predictWqi(currentPoint),
        detectAnomaly(currentPoint, historyPoints),
      ]);

      const nextStatus = anomalyRes.is_anomaly
        ? "critical"
        : compliance.hasBreach && wqiRes.status === "good"
          ? "warning"
          : wqiRes.status;

      await supabase
        .from("water_bodies")
        .update({
          wqi: wqiRes.wqi,
          status: nextStatus,
          freshness: "Current",
          updated_at: new Date().toISOString(),
        })
        .eq("id", wb.id);

      if (anomalyRes.is_anomaly || compliance.hasBreach) {
        const alertId = `alt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const alertSeverity: "critical" | "warning" = anomalyRes.is_anomaly
          ? "critical"
          : compliance.breachedCount >= 2
            ? "critical"
            : "warning";
        const alertTitle = anomalyRes.is_anomaly
          ? `${anomalyRes.label} (${pkt.tds_ppm} ppm)`
          : `${compliance.breachedParameters.join(" & ")} above limit`;

        await supabase.from("alerts").insert({
          id: alertId,
          water_body_id: wb.id,
          node_id: node.id,
          severity: alertSeverity,
          category: anomalyRes.is_anomaly ? "anomaly" : "threshold",
          title: alertTitle,
          body: `WQI dropped to ${wqiRes.wqi}/100 (${wqiRes.category}). Telemetry from ${node.id} flagged for verification.`,
          unread: true,
          review_status: "pending",
          ...(anomalyRes.is_anomaly
            ? {
                ml_model: anomalyRes.model,
                ml_label: anomalyRes.label,
                ml_score: anomalyRes.score,
                ml_delta: anomalyRes.delta,
              }
            : {}),
        });

        await Promise.all([
          persistComplianceChecks(alertId, wb.id, compliance),
          persistRemediationPlan(alertId, wb.id, {
            waterBodyName: wb.name,
            alertTitle,
            severity: alertSeverity,
            wqi: wqiRes.wqi,
            reading: currentPoint,
            compliance,
            ...(anomalyRes.is_anomaly
              ? {
                  mlAnomaly: {
                    model: anomalyRes.model,
                    label: anomalyRes.label,
                    score: anomalyRes.score,
                    delta: anomalyRes.delta,
                  },
                }
              : {}),
          }),
          notifyFollowersOnAlert({
            alertId,
            waterBodyId: wb.id,
            waterBodyName: wb.name,
            waterBodySlug: wb.slug,
            severity: alertSeverity,
            title: alertTitle,
            body: `WQI dropped to ${wqiRes.wqi}/100 (${wqiRes.category}). Telemetry from ${node.id} flagged for verification.`,
            wqi: wqiRes.wqi,
            breachedParameters: compliance.breachedParameters,
          }),
        ]);
      } else if (
        nextStatus === "good" &&
        (wb.status === "warning" || wb.status === "critical")
      ) {
        const recoveryTitle = `${wb.name} recovered to Good`;
        const recoveryBody = `Latest readings returned within CPCB Class C & WHO limits (WQI ${wqiRes.wqi}/100).`;
        await Promise.all([
          supabase.from("alerts").insert({
            id: `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            water_body_id: wb.id,
            node_id: node.id,
            severity: "info",
            category: "recovery",
            title: recoveryTitle,
            body: recoveryBody,
            unread: false,
            review_status: "approved",
          }),
          notifyChannelOnRecovery({
            waterBodyName: wb.name,
            waterBodySlug: wb.slug,
            title: recoveryTitle,
            body: recoveryBody,
            wqi: wqiRes.wqi,
          }),
        ]);
      }
    }

    accepted += 1;
  }

  return {
    ok: true as const,
    status: 200,
    accepted,
    rejected,
    errors,
    ...(pendingConfig ? { pendingConfig } : {}),
  };
}

/** Marks nodes offline when last_seen is older than 6 hours. */
export async function runOfflineNodeMonitor() {
  const supabase = createAdminClient();
  const cutoffIso = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();

  const { data: staleNodes, error } = await supabase
    .from("esp32_nodes")
    .select("id, water_body_id")
    .neq("status", "offline")
    .lt("last_seen", cutoffIso);

  if (error) {
    return { ok: false, error: error.message };
  }

  const markedOffline: string[] = [];
  for (const node of staleNodes ?? []) {
    await supabase
      .from("esp32_nodes")
      .update({ status: "offline", updated_at: new Date().toISOString() })
      .eq("id", node.id);

    if (node.water_body_id) {
      await supabase
        .from("water_bodies")
        .update({ freshness: "Offline", updated_at: new Date().toISOString() })
        .eq("id", node.water_body_id);
    }

    markedOffline.push(node.id);
  }

  let opsTelegramSent = false;
  if (markedOffline.length > 0) {
    const tg = await notifyTelegramOps({
      title: `${markedOffline.length} ESP32 node(s) marked offline`,
      lines: [
        `No heartbeat received for over 6 hours.`,
        `Nodes: ${markedOffline.join(", ")}`,
      ],
    });
    opsTelegramSent = tg.ok;
  }

  return { ok: true, markedOffline, opsTelegramSent };
}

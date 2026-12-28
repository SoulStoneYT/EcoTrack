#!/usr/bin/env node
/**
 * Software ESP32 Telemetry Simulator for EcoTrack (1s Live, Fleet & Viva Modes).
 *
 * Usage:
 *   node scripts/simulate-esp32.mjs --normal             # Single baseline reading
 *   node scripts/simulate-esp32.mjs --dumping            # Chemical dumping spike
 *   node scripts/simulate-esp32.mjs --recover            # Clean recovery reading
 *   node scripts/simulate-esp32.mjs --buffer             # Flush 3 offline buffered readings
 *   node scripts/simulate-esp32.mjs --bad-sig            # Verify HMAC rejection
 *   node scripts/simulate-esp32.mjs --live               # Continuous 1s stream for one node
 *   node scripts/simulate-esp32.mjs --fleet              # Continuous 1s stream for simulated lakes
 *
 * Optional flags / env:
 *   --node=esp32-demo-01   (or env NODE_ID)
 *   INGEST_URL             (default: http://localhost:3000/api/ingest)
 *   INGEST_SHARED_SECRET   (auto-reads from .env.local when omitted)
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";

const rawArgs = process.argv.slice(2);
const flags = new Set(rawArgs.filter((a) => !a.includes("=")));
const nodeFlag = rawArgs.find((a) => a.startsWith("--node="))?.split("=")[1];

function readEnvLocalSecret() {
  try {
    const envPath = path.resolve(process.cwd(), ".env.local");
    if (!fs.existsSync(envPath)) return "";
    const content = fs.readFileSync(envPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^\s*INGEST_SHARED_SECRET\s*=\s*(.+)\s*$/);
      if (match) return match[1].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    // ignore
  }
  return "";
}

const INGEST_URL = process.env.INGEST_URL || "http://localhost:3000/api/ingest";
const SECRET = process.env.INGEST_SHARED_SECRET || readEnvLocalSecret();
const NODE_ID = nodeFlag || process.env.NODE_ID || "esp32-powai-n02";

const FLEET_NODES = [
  { id: "esp32-powai-n02", baseTds: 315, baseTurb: 3.4, baseTemp: 26.2 },
  { id: "esp32-vihar-n04", baseTds: 365, baseTurb: 4.1, baseTemp: 26.8 },
];

if (!SECRET && !flags.has("--bad-sig")) {
  console.error(
    "Missing INGEST_SHARED_SECRET. Set it in .env.local or your shell before running."
  );
  process.exit(1);
}

function makePacket(nodeId, overrides = {}, baselines = { tds: 318, turb: 3.5, temp: 26.2 }) {
  const t = Date.now() / 1000;
  const wave = Math.sin(t / 12);
  const jitter = (amp) => (Math.random() - 0.5) * amp;
  return {
    node_id: nodeId,
    tds_ppm: Number((baselines.tds + wave * 22 + jitter(8)).toFixed(1)),
    turbidity_ntu: Number((baselines.turb + Math.cos(t / 15) * 0.45 + jitter(0.2)).toFixed(2)),
    temp_c: Number((baselines.temp + Math.sin(t / 30) * 0.35 + jitter(0.15)).toFixed(2)),
    rssi_dbm: -63 + Math.round(jitter(6)),
    battery_v: 3.91,
    fw: "v2.0.0-sim",
    buffered_queue: 0,
    is_buffered: false,
    is_live: false,
    ts: new Date().toISOString(),
    ...overrides,
  };
}

async function sendPayload(payload, forceBadSig = false) {
  const rawBody = JSON.stringify(payload);
  const signature = forceBadSig
    ? "deadbeefinvalid"
    : crypto.createHmac("sha256", SECRET).update(rawBody, "utf8").digest("hex");

  const res = await fetch(INGEST_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Signature": signature,
    },
    body: rawBody,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

if (flags.has("--live") || flags.has("--fleet")) {
  const isFleet = flags.has("--fleet");
  console.log(
    isFleet
      ? `Streaming FLEET (${FLEET_NODES.map((n) => n.id).join(", ")}) every 1s → ${INGEST_URL} (Ctrl+C to stop)`
      : `Streaming LIVE (${NODE_ID}) every 1s → ${INGEST_URL} (Ctrl+C to stop)`
  );

  let tick = 0;
  const runTick = async () => {
    tick += 1;
    try {
      if (isFleet) {
        for (const n of FLEET_NODES) {
          const pkt = makePacket(
            n.id,
            { is_live: true },
            { tds: n.baseTds, turb: n.baseTurb, temp: n.baseTemp }
          );
          const { status } = await sendPayload(pkt);
          console.log(
            `[#${tick}] ${n.id} TDS=${pkt.tds_ppm} Turb=${pkt.turbidity_ntu} Temp=${pkt.temp_c} → HTTP ${status}`
          );
        }
      } else {
        const pkt = makePacket(NODE_ID, { is_live: true });
        const { status } = await sendPayload(pkt);
        console.log(
          `[#${tick}] ${NODE_ID} TDS=${pkt.tds_ppm} Turb=${pkt.turbidity_ntu} Temp=${pkt.temp_c} → HTTP ${status}`
        );
      }
    } catch (err) {
      console.error(`[#${tick}] Network error:`, err.message);
    }
  };

  void runTick();
  setInterval(() => void runTick(), 1000);
} else {
  let payload;
  if (flags.has("--dumping")) {
    console.log(`Mode: --dumping (${NODE_ID})`);
    payload = makePacket(NODE_ID, {
      tds_ppm: 740,
      turbidity_ntu: 14.6,
      temp_c: 29.4,
    });
  } else if (flags.has("--recover")) {
    console.log(`Mode: --recover (${NODE_ID})`);
    payload = makePacket(NODE_ID, {
      tds_ppm: 282,
      turbidity_ntu: 2.5,
      temp_c: 25.5,
    });
  } else if (flags.has("--buffer")) {
    console.log(`Mode: --buffer (${NODE_ID})`);
    const now = Date.now();
    payload = [
      makePacket(NODE_ID, { ts: new Date(now - 20 * 60000).toISOString(), is_buffered: true, buffered_queue: 2 }),
      makePacket(NODE_ID, { ts: new Date(now - 10 * 60000).toISOString(), is_buffered: true, buffered_queue: 1 }),
      makePacket(NODE_ID, { ts: new Date(now).toISOString(), is_buffered: true, buffered_queue: 0 }),
    ];
  } else {
    console.log(flags.has("--bad-sig") ? `Mode: --bad-sig (${NODE_ID})` : `Mode: --normal (${NODE_ID})`);
    payload = makePacket(NODE_ID);
  }

  const { status, data } = await sendPayload(payload, flags.has("--bad-sig"));
  console.log(`HTTP ${status}`, JSON.stringify(data, null, 2));
}

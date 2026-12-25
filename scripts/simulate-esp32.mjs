#!/usr/bin/env node
/**
 * Software ESP32 Telemetry Simulator for EcoTrack (Stage 4 — No Hardware Needed).
 *
 * Usage:
 *   node scripts/simulate-esp32.mjs --normal
 *   node scripts/simulate-esp32.mjs --dumping
 *   node scripts/simulate-esp32.mjs --buffer
 *   node scripts/simulate-esp32.mjs --bad-sig
 *
 * Environment variables:
 *   INGEST_URL          (default: http://localhost:3000/api/ingest)
 *   INGEST_SHARED_SECRET (must match .env.local INGEST_SHARED_SECRET)
 *   NODE_ID             (default: esp32-powai-n02)
 */

import crypto from "crypto";

const args = new Set(process.argv.slice(2));
const INGEST_URL = process.env.INGEST_URL || "http://localhost:3000/api/ingest";
const SECRET = process.env.INGEST_SHARED_SECRET || "";
const NODE_ID = process.env.NODE_ID || "esp32-powai-n02";

if (!SECRET && !args.has("--bad-sig")) {
  console.error(
    "Missing INGEST_SHARED_SECRET. Set it in your shell to match .env.local before running."
  );
  process.exit(1);
}

function makePacket(overrides = {}) {
  return {
    node_id: NODE_ID,
    water_body: "powai-lake",
    tds_ppm: Number((315 + Math.random() * 25).toFixed(1)),
    turbidity_ntu: Number((3.8 + Math.random() * 0.8).toFixed(2)),
    temp_c: Number((26.1 + Math.random() * 0.7).toFixed(2)),
    rssi_dbm: -63,
    battery_v: 3.91,
    fw: "v1.4.2-sim",
    buffered_queue: 0,
    is_buffered: false,
    ts: new Date().toISOString(),
    ...overrides,
  };
}

let payload;
if (args.has("--dumping")) {
  console.log("Mode: --dumping (simulating sudden chemical dumping spike)");
  payload = makePacket({
    tds_ppm: 740,
    turbidity_ntu: 14.6,
    temp_c: 29.4,
  });
} else if (args.has("--buffer")) {
  console.log("Mode: --buffer (flushing 3 offline-buffered readings)");
  const now = Date.now();
  payload = [
    makePacket({ ts: new Date(now - 20 * 60000).toISOString(), is_buffered: true, buffered_queue: 2 }),
    makePacket({ ts: new Date(now - 10 * 60000).toISOString(), is_buffered: true, buffered_queue: 1 }),
    makePacket({ ts: new Date(now).toISOString(), is_buffered: true, buffered_queue: 0 }),
  ];
} else {
  console.log(args.has("--bad-sig") ? "Mode: --bad-sig (testing HMAC rejection)" : "Mode: --normal");
  payload = makePacket();
}

const rawBody = JSON.stringify(payload);
const signature = args.has("--bad-sig")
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

const data = await res.json();
console.log(`HTTP ${res.status}`, JSON.stringify(data, null, 2));

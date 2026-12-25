import { createClient } from "@/backend/supabase/server";
import type { Esp32Node } from "@/frontend/data/mock-ecotrack";
import { formatRelativeTime, formatShortDate } from "@/backend/utils/format";

interface NodeRow {
  id: string;
  water_body_id: string | null;
  status: "good" | "warning" | "offline";
  rssi_dbm: number;
  battery_volts: number;
  buffered_queue: number;
  firmware_version: string;
  last_seen: string | null;
  calibrated_at: string | null;
  thresholds_label: string;
  lat: number;
  lng: number;
  sampling_interval: "30s" | "1m" | "5m" | "15m" | "30m";
  active_probes: { temperature: boolean; tds: boolean; turbidity: boolean };
}

export async function listEsp32Nodes(): Promise<Esp32Node[]> {
  const supabase = await createClient();

  const [{ data: nodes, error }, { data: wbs }] = await Promise.all([
    supabase
      .from("esp32_nodes")
      .select(
        "id, water_body_id, status, rssi_dbm, battery_volts, buffered_queue, firmware_version, last_seen, calibrated_at, thresholds_label, lat, lng, sampling_interval, active_probes"
      )
      .order("id", { ascending: true }),
    supabase.from("water_bodies").select("id, name"),
  ]);

  if (error || !nodes) return [];

  const nameMap = new Map<string, string>();
  for (const wb of wbs ?? []) {
    nameMap.set(wb.id, wb.name);
  }

  return (nodes as NodeRow[]).map((n) => ({
    id: n.id,
    waterBodyName: (n.water_body_id && nameMap.get(n.water_body_id)) || "Unassigned",
    status: n.status,
    rssiDbm: n.rssi_dbm,
    batteryVolts: Number(n.battery_volts),
    bufferedQueue: n.buffered_queue,
    firmwareVersion: n.firmware_version,
    lastSeen: formatRelativeTime(n.last_seen),
    calibratedAt: formatShortDate(n.calibrated_at),
    thresholds: n.thresholds_label,
    coordinates: { lat: n.lat, lng: n.lng },
    samplingInterval: n.sampling_interval,
    activeProbes: n.active_probes,
  }));
}

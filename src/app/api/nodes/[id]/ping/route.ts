import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";
import { formatRelativeTime } from "@/backend/utils/format";

/** POST /api/nodes/[id]/ping — Reports the latest stored heartbeat telemetry for an ESP32 node. */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireRole(["Technician", "Admin"]);
  if (!gate.ok) return gate.response;

  const { id } = await params;
  const supabase = await createClient();
  const { data: node, error } = await supabase
    .from("esp32_nodes")
    .select("id, status, rssi_dbm, battery_volts, buffered_queue, last_seen, config_pending_sync")
    .eq("id", id)
    .single();

  if (error || !node) {
    return NextResponse.json({ error: "Node not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    nodeId: node.id,
    status: node.status,
    rssiDbm: node.rssi_dbm,
    batteryVolts: Number(node.battery_volts),
    bufferedQueue: node.buffered_queue,
    lastSeen: formatRelativeTime(node.last_seen),
    configPendingSync: node.config_pending_sync,
  });
}

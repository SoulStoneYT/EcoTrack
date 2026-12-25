import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";
import { formatAlertTimestamp } from "@/backend/utils/format";

/** GET /api/admin/ingestion — Returns recent ESP32 ingestion logs for Admin inspection. */
export async function GET() {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ingestion_logs")
    .select("id, node_id, status, hmac_verified, error_reason, payload, received_at")
    .order("received_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    items: (data ?? []).map((row) => ({
      id: String(row.id),
      nodeId: row.node_id ?? "unknown",
      status: row.status as "valid" | "buffered" | "rejected",
      hmacVerified: row.hmac_verified,
      errorReason: row.error_reason,
      payload: row.payload,
      receivedAt: formatAlertTimestamp(row.received_at),
    })),
  });
}

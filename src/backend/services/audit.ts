import { createClient } from "@/backend/supabase/server";
import type { AuditEvent, WaterStatus } from "@/frontend/data/mock-ecotrack";
import { formatAlertTimestamp } from "@/backend/utils/format";

export async function listAuditEvents(limit = 50): Promise<AuditEvent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_events")
    .select("id, event, target, actor, severity, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return data.map((row) => ({
    id: `aud-${row.id}`,
    event: row.event,
    target: row.target,
    actor: row.actor,
    severity: row.severity as WaterStatus,
    timestamp: formatAlertTimestamp(row.created_at),
  }));
}

import { createClient } from "@/backend/supabase/server";
import type {
  AlertItem,
  ComplianceCheck,
  RemediationStep,
} from "@/frontend/data/mock-ecotrack";
import { formatAlertTimestamp } from "@/backend/utils/format";

export interface RecoveryAlertItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  waterBodyName: string;
  waterBodySlug: string;
  unread: boolean;
}

export async function listAlerts(options?: {
  waterBodyId?: string;
  limit?: number;
}): Promise<AlertItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("alerts")
    .select(
      "id, water_body_id, severity, title, body, unread, ml_model, ml_label, ml_score, ml_delta, created_at"
    )
    .in("severity", ["warning", "critical"])
    .order("created_at", { ascending: false });

  if (options?.waterBodyId) {
    query = query.eq("water_body_id", options.waterBodyId);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const [{ data: rows, error }, { data: wbs }] = await Promise.all([
    query,
    supabase.from("water_bodies").select("id, name, slug"),
  ]);

  if (error || !rows) return [];

  const wbMap = new Map<string, { name: string; slug: string }>();
  for (const wb of wbs ?? []) {
    wbMap.set(wb.id, { name: wb.name, slug: wb.slug });
  }

  return rows.map((row) => {
    const wb = wbMap.get(row.water_body_id);
    return {
      id: row.id,
      severity: row.severity as "warning" | "critical",
      title: row.title,
      body: row.body,
      timestamp: formatAlertTimestamp(row.created_at),
      waterBodyName: wb?.name ?? row.water_body_id,
      waterBodySlug: wb?.slug ?? "",
      unread: row.unread,
      ...(row.ml_model && row.ml_label
        ? {
            mlAnomaly: {
              model: row.ml_model,
              label: row.ml_label,
              score: Number(row.ml_score ?? 0),
              delta: row.ml_delta ?? "",
            },
          }
        : {}),
    };
  });
}

export async function countOpenAlerts(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("alerts")
    .select("id", { count: "exact", head: true })
    .in("severity", ["warning", "critical"]);

  if (error || count === null) return 0;
  return count;
}

export async function listRecoveryAlerts(options?: {
  waterBodyId?: string;
  limit?: number;
}): Promise<RecoveryAlertItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("alerts")
    .select("id, water_body_id, title, body, unread, created_at")
    .eq("category", "recovery")
    .order("created_at", { ascending: false })
    .limit(options?.limit ?? 10);

  if (options?.waterBodyId) {
    query = query.eq("water_body_id", options.waterBodyId);
  }

  const [{ data: rows, error }, { data: wbs }] = await Promise.all([
    query,
    supabase.from("water_bodies").select("id, name, slug"),
  ]);

  if (error || !rows) return [];

  const wbMap = new Map<string, { name: string; slug: string }>();
  for (const wb of wbs ?? []) {
    wbMap.set(wb.id, { name: wb.name, slug: wb.slug });
  }

  return rows.map((row) => {
    const wb = wbMap.get(row.water_body_id);
    return {
      id: row.id,
      title: row.title,
      body: row.body,
      timestamp: formatAlertTimestamp(row.created_at),
      waterBodyName: wb?.name ?? row.water_body_id,
      waterBodySlug: wb?.slug ?? "",
      unread: row.unread,
    };
  });
}

export async function listComplianceChecks(
  alertId?: string
): Promise<ComplianceCheck[]> {
  const supabase = await createClient();
  let query = supabase
    .from("compliance_checks")
    .select("parameter, measured, limit_label, standard, status")
    .order("created_at", { ascending: false });

  if (alertId) {
    query = query.eq("alert_id", alertId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map((row) => ({
    parameter: row.parameter,
    measured: row.measured,
    limit: row.limit_label,
    standard: row.standard as "WHO" | "CPCB Class C",
    status: row.status as "Breached" | "Compliant",
  }));
}

export async function getLatestRemediationSteps(
  alertId?: string
): Promise<RemediationStep[]> {
  const supabase = await createClient();
  let query = supabase
    .from("remediation_plans")
    .select("steps")
    .order("created_at", { ascending: false })
    .limit(1);

  if (alertId) {
    query = query.eq("alert_id", alertId);
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data || !Array.isArray(data.steps)) return [];
  return data.steps as RemediationStep[];
}

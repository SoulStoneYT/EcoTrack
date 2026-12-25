import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";
import { formatAlertTimestamp, formatRelativeTime } from "@/backend/utils/format";
import {
  getLatestRemediationSteps,
  listComplianceChecks,
} from "@/backend/services/alerts";
import type {
  ComplianceCheck,
  RemediationStep,
} from "@/frontend/data/mock-ecotrack";

export interface UnifiedQueueItem {
  id: string;
  sourceId: string;
  sourceType: "alert" | "device" | "report" | "community";
  item: string;
  waterBody: string;
  category: "Alerts" | "Devices" | "Reports" | "Community";
  status: "warning" | "offline" | "info";
  reviewStatus: string;
  wqi: number;
  anomalyScore?: string;
  time: string;
  notes: string;
  photoUrl?: string | null;
}

export interface RemediationPlanSummary {
  id: string;
  status: string;
  generatedBy: string;
  steps: RemediationStep[];
}

/** GET /api/admin/queues — Builds the unified Admin review queue from Supabase. */
export async function GET() {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const supabase = await createClient();

  const [
    { data: wbs },
    { data: alerts },
    { data: nodes },
    { data: reports },
    { data: communityReports },
    { data: allChecks },
    { data: allPlans },
    complianceChecks,
    remediationSteps,
  ] = await Promise.all([
    supabase.from("water_bodies").select("id, name, wqi"),
    supabase
      .from("alerts")
      .select(
        "id, water_body_id, severity, title, body, review_status, ml_model, ml_score, ml_delta, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("esp32_nodes")
      .select("id, water_body_id, status, rssi_dbm, battery_volts, buffered_queue, last_seen")
      .eq("status", "offline"),
    supabase
      .from("reports")
      .select("id, water_body_id, title, summary, review_status, created_at")
      .in("review_status", ["draft", "pending"])
      .order("created_at", { ascending: false }),
    supabase
      .from("community_reports")
      .select("id, water_body_id, location_label, category, description, photo_url, status, created_at")
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("compliance_checks")
      .select("alert_id, parameter, measured, limit_label, standard, status")
      .order("created_at", { ascending: false })
      .limit(120),
    supabase
      .from("remediation_plans")
      .select("id, alert_id, status, generated_by, steps")
      .order("created_at", { ascending: false })
      .limit(40),
    listComplianceChecks(),
    getLatestRemediationSteps(),
  ]);

  const wbMap = new Map<string, { name: string; wqi: number }>();
  for (const wb of wbs ?? []) {
    wbMap.set(wb.id, { name: wb.name, wqi: wb.wqi });
  }

  const checksByAlertId: Record<string, ComplianceCheck[]> = {};
  for (const c of allChecks ?? []) {
    if (!c.alert_id) continue;
    if (!checksByAlertId[c.alert_id]) checksByAlertId[c.alert_id] = [];
    checksByAlertId[c.alert_id].push({
      parameter: c.parameter,
      measured: c.measured,
      limit: c.limit_label,
      standard: c.standard as "WHO" | "CPCB Class C",
      status: c.status as "Breached" | "Compliant",
    });
  }

  const plansByAlertId: Record<string, RemediationPlanSummary> = {};
  for (const p of allPlans ?? []) {
    if (!p.alert_id || plansByAlertId[p.alert_id]) continue;
    plansByAlertId[p.alert_id] = {
      id: p.id,
      status: p.status,
      generatedBy: p.generated_by,
      steps: Array.isArray(p.steps) ? (p.steps as RemediationStep[]) : [],
    };
  }

  const latestPlan = allPlans?.[0];
  const items: UnifiedQueueItem[] = [];

  for (const a of alerts ?? []) {
    const wb = wbMap.get(a.water_body_id);
    items.push({
      id: `alert-${a.id}`,
      sourceId: a.id,
      sourceType: "alert",
      item: a.title,
      waterBody: wb?.name ?? a.water_body_id,
      category: "Alerts",
      status: a.severity === "critical" ? "warning" : "warning",
      reviewStatus: a.review_status,
      wqi: wb?.wqi ?? 0,
      anomalyScore:
        a.ml_model && a.ml_score !== null
          ? `${a.ml_model} · Anomaly Score: ${Number(a.ml_score).toFixed(2)}${a.ml_delta ? ` · ${a.ml_delta}` : ""}`
          : undefined,
      time: formatAlertTimestamp(a.created_at),
      notes: a.body,
    });
  }

  for (const n of nodes ?? []) {
    const wb = n.water_body_id ? wbMap.get(n.water_body_id) : undefined;
    items.push({
      id: `device-${n.id}`,
      sourceId: n.id,
      sourceType: "device",
      item: `${n.id} offline > 6h`,
      waterBody: wb?.name ?? "Unassigned",
      category: "Devices",
      status: "offline",
      reviewStatus: "pending",
      wqi: wb?.wqi ?? 0,
      time: formatRelativeTime(n.last_seen),
      notes: `Last RSSI ${n.rssi_dbm} dBm, battery ${Number(n.battery_volts).toFixed(2)}V, ${n.buffered_queue} readings buffered locally.`,
    });
  }

  for (const r of reports ?? []) {
    const wb = wbMap.get(r.water_body_id);
    items.push({
      id: `report-${r.id}`,
      sourceId: r.id,
      sourceType: "report",
      item: r.title,
      waterBody: wb?.name ?? r.water_body_id,
      category: "Reports",
      status: "info",
      reviewStatus: r.review_status,
      wqi: wb?.wqi ?? 0,
      time: formatAlertTimestamp(r.created_at),
      notes: r.summary,
    });
  }

  for (const c of communityReports ?? []) {
    const wb = c.water_body_id ? wbMap.get(c.water_body_id) : undefined;
    items.push({
      id: `community-${c.id}`,
      sourceId: String(c.id),
      sourceType: "community",
      item: `${c.category} — ${c.location_label}`,
      waterBody: wb?.name ?? c.location_label,
      category: "Community",
      status: "info",
      reviewStatus: c.status,
      wqi: wb?.wqi ?? 0,
      time: formatAlertTimestamp(c.created_at),
      notes: c.description,
      photoUrl: c.photo_url,
    });
  }

  return NextResponse.json({
    items,
    complianceChecks,
    checksByAlertId,
    remediationSteps,
    remediationPlanId: latestPlan?.id ?? null,
    remediationPlanStatus: latestPlan?.status ?? "draft",
    remediationGeneratedBy: latestPlan?.generated_by ?? "Tier-2 AI · CPCB / WHO Mapped",
    plansByAlertId,
  });
}

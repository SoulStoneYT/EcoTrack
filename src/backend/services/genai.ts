import { createAdminClient } from "@/backend/supabase/admin";
import type { RemediationStep } from "@/frontend/data/mock-ecotrack";
import type {
  ComplianceEvaluation,
  ReadingSample,
} from "@/backend/services/standards";

/**
 * Tier-2 Generative AI Core (Gemini API Free Tier via Google AI Studio).
 * Produces structured CPCB/WHO-mapped remediation action plans and monthly water quality
 * report drafts strictly grounded in deterministic sensor & compliance numbers.
 * Falls back cleanly to rule-based templates when `GEMINI_API_KEY` is not set.
 */

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_TIMEOUT_MS = 12000;

export function getTier2Status(): "online" | "fallback" {
  return process.env.GEMINI_API_KEY?.trim() ? "online" : "fallback";
}

export interface RemediationContext {
  waterBodyName: string;
  alertTitle: string;
  severity: "warning" | "critical";
  wqi: number;
  reading: ReadingSample;
  compliance: ComplianceEvaluation;
  mlAnomaly?: {
    model: string;
    label: string;
    score: number;
    delta: string;
  };
}

export interface GeneratedPlan {
  steps: RemediationStep[];
  generatedBy: string;
  provider: "gemini" | "fallback";
}

function buildFallbackSteps(ctx: RemediationContext): RemediationStep[] {
  const breached = new Set(ctx.compliance.breachedParameters);
  const steps: RemediationStep[] = [];
  let idx = 1;

  if (ctx.mlAnomaly || ctx.severity === "critical") {
    steps.push({
      step: idx++,
      action: `Dispatch field team to ${ctx.waterBodyName} for grab-sampling and visual inspection of nearby storm drains or inflow channels.`,
      priority: "Immediate",
      assignee: "Field Tech",
    });
  }

  if (breached.has("TDS")) {
    steps.push({
      step: idx++,
      action: `TDS reached ${ctx.reading.tds_ppm.toFixed(0)} ppm (above CPCB Class C limit). Screen sample for electrical conductivity, chlorides, and industrial/sewage discharge markers.`,
      priority: "Immediate",
      assignee: "Admin",
    });
  }

  if (breached.has("Turbidity")) {
    steps.push({
      step: idx++,
      action: `Turbidity reached ${ctx.reading.turbidity_ntu.toFixed(1)} NTU (above WHO guideline). Inspect siltation traps, shoreline runoff, and check probe lens for biofouling.`,
      priority: breached.has("TDS") ? "24h" : "Immediate",
      assignee: "Field Tech",
    });
  }

  if (breached.has("Temperature")) {
    steps.push({
      step: idx++,
      action: `Water temperature reached ${ctx.reading.temp_c.toFixed(1)} °C (above thermal limit). Survey cooling-water outfalls and monitor dissolved oxygen risk over the next 24 hours.`,
      priority: "24h",
      assignee: "Admin",
    });
  }

  steps.push({
    step: idx++,
    action: `Issue a precautionary public advisory for ${ctx.waterBodyName} and verify recovery across consecutive telemetry intervals until WQI stabilizes above 70.`,
    priority: "24h",
    assignee: "Admin",
  });

  steps.push({
    step: idx++,
    action: `Recalibrate ESP32 TDS (1413 µS/cm) and turbidity (0 NTU) probes once the incident stabilizes, then log completion in the maintenance audit trail.`,
    priority: "Field Verification",
    assignee: "Field Tech",
  });

  return steps.slice(0, 5);
}

function normalizeSteps(raw: unknown): RemediationStep[] {
  if (!Array.isArray(raw)) return [];
  const allowedPriority = new Set(["Immediate", "24h", "Field Verification"]);
  const allowedAssignee = new Set(["Admin", "Field Tech"]);

  const clean: RemediationStep[] = [];
  for (let i = 0; i < raw.length && clean.length < 5; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const action = typeof obj.action === "string" ? obj.action.trim() : "";
    if (!action) continue;

    const rawPriority = String(obj.priority ?? "24h");
    const priority: RemediationStep["priority"] = allowedPriority.has(rawPriority)
      ? (rawPriority as RemediationStep["priority"])
      : "24h";

    const rawAssignee = String(obj.assignee ?? "Field Tech");
    const assignee: RemediationStep["assignee"] = allowedAssignee.has(rawAssignee)
      ? (rawAssignee as RemediationStep["assignee"])
      : "Field Tech";

    clean.push({
      step: clean.length + 1,
      action: action.slice(0, 280),
      priority,
      assignee,
    });
  }
  return clean;
}

async function callGeminiJson<T>(prompt: string): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateRemediationPlan(
  ctx: RemediationContext
): Promise<GeneratedPlan> {
  const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const complianceSummary = ctx.compliance.checks
    .map(
      (c) =>
        `- ${c.parameter}: ${c.measured} vs ${c.standard} ${c.limitLabel} (${c.status})`
    )
    .join("\n");

  const anomalySummary = ctx.mlAnomaly
    ? `${ctx.mlAnomaly.model} flagged "${ctx.mlAnomaly.label}" (score ${ctx.mlAnomaly.score.toFixed(2)}, ${ctx.mlAnomaly.delta}).`
    : "No ML anomaly flag.";

  const prompt = [
    "You are an environmental water-quality response advisor for EcoTrack (India).",
    "Return ONLY valid JSON matching: { \"steps\": [{ \"step\": 1, \"action\": \"...\", \"priority\": \"Immediate\" | \"24h\" | \"Field Verification\", \"assignee\": \"Admin\" | \"Field Tech\" }] }.",
    "Rules:",
    "- Generate 3 to 5 concise, actionable remediation steps grounded strictly in the measured numbers below.",
    "- Do NOT invent regulatory limits different from the provided CPCB Class C / WHO statuses.",
    "- Use plain, operational language (max 220 characters per action).",
    "",
    `Water body: ${ctx.waterBodyName}`,
    `Alert: ${ctx.alertTitle} (severity: ${ctx.severity})`,
    `Computed WQI: ${ctx.wqi}/100`,
    `Telemetry: TDS=${ctx.reading.tds_ppm} ppm, Turbidity=${ctx.reading.turbidity_ntu} NTU, Temperature=${ctx.reading.temp_c} °C`,
    `ML context: ${anomalySummary}`,
    "Deterministic compliance checks:",
    complianceSummary,
  ].join("\n");

  const parsed = await callGeminiJson<{ steps?: unknown }>(prompt);
  const steps = normalizeSteps(parsed?.steps);

  if (steps.length >= 2) {
    return {
      steps,
      generatedBy: `Gemini (${modelName}) · CPCB / WHO Mapped`,
      provider: "gemini",
    };
  }

  return {
    steps: buildFallbackSteps(ctx),
    generatedBy: "Rule-based Fallback · CPCB / WHO Mapped",
    provider: "fallback",
  };
}

/** Persists a newly generated remediation plan draft linked to an alert. */
export async function persistRemediationPlan(
  alertId: string,
  waterBodyId: string,
  ctx: RemediationContext
): Promise<{ ok: boolean; planId?: string; provider?: "gemini" | "fallback"; error?: string }> {
  try {
    const plan = await generateRemediationPlan(ctx);
    const planId = `rem-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const supabase = createAdminClient();

    const { error } = await supabase.from("remediation_plans").insert({
      id: planId,
      alert_id: alertId,
      water_body_id: waterBodyId,
      status: "draft",
      generated_by: plan.generatedBy,
      steps: plan.steps,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true, planId, provider: plan.provider };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to persist remediation plan.",
    };
  }
}

export interface LakeSummaryInput {
  waterBodyName: string;
  type: string;
  location: string;
  rangeLabel: string;
  wqi: number;
  status: string;
  readingCount: number;
  safePct: number;
  avgTds: number;
  minTds: number;
  maxTds: number;
  avgTurbidity: number;
  minTurbidity: number;
  maxTurbidity: number;
  avgTemp: number;
  minTemp: number;
  maxTemp: number;
  alertCount: number;
  criticalAlerts: number;
  complianceSummary: string;
  satelliteSummary: string;
  nodeSummary: string;
}

export interface LakeExecutiveSummary {
  headline: string;
  paragraphs: string[];
  recommendations: string[];
  provider: "gemini" | "fallback";
  generatedBy: string;
}

/**
 * Generates an on-demand AI executive summary for any lake PDF report,
 * strictly grounded in verified database statistics.
 */
export async function generateLakeExecutiveSummary(
  input: LakeSummaryInput
): Promise<LakeExecutiveSummary> {
  const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const prompt = [
    "You are an environmental water-quality analyst preparing an official EcoTrack PDF report.",
    'Return ONLY valid JSON matching: { "headline": "...", "paragraphs": ["...", "..."], "recommendations": ["...", "..."] }',
    "Rules:",
    "- Use ONLY the verified numbers provided below. Never invent extra measurements or dates.",
    "- headline: crisp 1-sentence executive takeaway (max 140 chars).",
    "- paragraphs: 2 to 3 concise, plain-language paragraphs covering current water quality, parameter trends & compliance, and satellite/sensor context.",
    "- recommendations: 3 concrete next steps (max 140 chars each).",
    "- Do NOT use markdown formatting (no **, no #).",
    "",
    `Lake: ${input.waterBodyName} (${input.type}, ${input.location})`,
    `Period: ${input.rangeLabel}`,
    `Current WQI: ${input.wqi}/100 (${input.status})`,
    `Readings analyzed: ${input.readingCount} (${input.safePct}% within safe CPCB/WHO limits)`,
    `TDS (ppm): avg ${input.avgTds}, min ${input.minTds}, max ${input.maxTds}`,
    `Turbidity (NTU): avg ${input.avgTurbidity}, min ${input.minTurbidity}, max ${input.maxTurbidity}`,
    `Temperature (°C): avg ${input.avgTemp}, min ${input.minTemp}, max ${input.maxTemp}`,
    `Alerts: ${input.alertCount} total (${input.criticalAlerts} critical)`,
    `Compliance: ${input.complianceSummary}`,
    `Satellite: ${input.satelliteSummary}`,
    `Sensor Node: ${input.nodeSummary}`,
  ].join("\n");

  const ai = await callGeminiJson<{
    headline?: string;
    paragraphs?: unknown;
    recommendations?: unknown;
  }>(prompt);

  const paragraphs = Array.isArray(ai?.paragraphs)
    ? ai.paragraphs
        .map((p) => (typeof p === "string" ? p.trim() : ""))
        .filter(Boolean)
        .slice(0, 3)
    : [];
  const recommendations = Array.isArray(ai?.recommendations)
    ? ai.recommendations
        .map((r) => (typeof r === "string" ? r.trim() : ""))
        .filter(Boolean)
        .slice(0, 4)
    : [];

  if (ai?.headline && paragraphs.length >= 2 && recommendations.length >= 2) {
    return {
      headline: ai.headline.trim().slice(0, 180),
      paragraphs,
      recommendations,
      provider: "gemini",
      generatedBy: `Gemini (${modelName}) · Verified Metrics`,
    };
  }

  const wqiTone =
    input.wqi >= 75
      ? "generally healthy surface water conditions"
      : input.wqi >= 50
        ? "moderate water quality requiring routine watch"
        : "stressed water quality requiring active intervention";

  return {
    headline: `${input.waterBodyName} shows ${wqiTone} (WQI ${input.wqi}/100) over the past ${input.rangeLabel}.`,
    paragraphs: [
      `EcoTrack analyzed ${input.readingCount} validated sensor reading(s) for ${input.waterBodyName} over the past ${input.rangeLabel}, with ${input.safePct}% meeting both CPCB Class C and WHO baseline thresholds. Current overall status is rated "${input.status}" with a Water Quality Index of ${input.wqi}/100.`,
      `Total Dissolved Solids averaged ${input.avgTds} ppm (range ${input.minTds}–${input.maxTds} ppm) against the 500 ppm CPCB Class C limit, turbidity averaged ${input.avgTurbidity} NTU (range ${input.minTurbidity}–${input.maxTurbidity} NTU) against the 5.0 NTU WHO guideline, and temperature averaged ${input.avgTemp} °C (range ${input.minTemp}–${input.maxTemp} °C). ${input.alertCount} alert(s) were logged during this window (${input.criticalAlerts} critical).`,
      `${input.satelliteSummary} ${input.nodeSummary}`,
    ],
    recommendations:
      input.criticalAlerts > 0 || input.wqi < 50
        ? [
            `Conduct immediate field grab-sampling at ${input.waterBodyName} to verify high TDS/turbidity readings.`,
            "Inspect nearby storm-water inlets or discharge points for point-source contamination.",
            "Keep public advisory active until consecutive readings remain within CPCB Class C and WHO limits.",
          ]
        : [
            `Maintain scheduled ESP32 probe calibration checks (TDS 1413 uS/cm, Turbidity 0 NTU) at ${input.waterBodyName}.`,
            "Review the next Sentinel-2 optical pass for shifts in NDWI extent, NDTI turbidity proxy, or NDCI algae index.",
            "Continue routine monitoring and track seasonal drift against 30-day baselines.",
          ],
    provider: "fallback",
    generatedBy: "Verified System Summary (CPCB / WHO Grounded)",
  };
}

export interface MonthlyDraftResult {
  ok: boolean;
  status: number;
  created: string[];
  skipped: string[];
  provider: "gemini" | "fallback";
  error?: string;
}

/**
 * Generates verified AI-assisted monthly water quality report drafts for all monitored
 * water bodies (or a single water body), queued as `pending` in `/admin/queues`.
 */
export async function generateMonthlyReportDrafts(options?: {
  waterBodyId?: string;
  actorLabel?: string;
}): Promise<MonthlyDraftResult> {
  const supabase = createAdminClient();
  const now = new Date();
  const sinceIso = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const periodKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const periodLabel = now.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  let wbQuery = supabase
    .from("water_bodies")
    .select("id, slug, name, wqi, status");
  if (options?.waterBodyId) {
    wbQuery = wbQuery.eq("id", options.waterBodyId);
  }
  const { data: waterBodies, error: wbErr } = await wbQuery;
  if (wbErr || !waterBodies) {
    return {
      ok: false,
      status: 500,
      created: [],
      skipped: [],
      provider: getTier2Status() === "online" ? "gemini" : "fallback",
      error: wbErr?.message ?? "Failed to load water bodies.",
    };
  }

  const created: string[] = [];
  const skipped: string[] = [];
  let usedGemini = false;

  for (const wb of waterBodies) {
    const slug = `${wb.slug}-${periodKey}`;
    const { data: existing } = await supabase
      .from("reports")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (existing) {
      skipped.push(slug);
      continue;
    }

    const [{ data: readings }, { data: alerts }, { data: satRows }] =
      await Promise.all([
        supabase
          .from("sensor_readings")
          .select("tds_ppm, turbidity_ntu, temp_c")
          .eq("water_body_id", wb.id)
          .eq("is_valid", true)
          .gte("recorded_at", sinceIso)
          .limit(2000),
        supabase
          .from("alerts")
          .select("severity, ml_label")
          .eq("water_body_id", wb.id)
          .gte("created_at", sinceIso),
        supabase
          .from("satellite_observations")
          .select("acquired_at, water_extent_ha, cloud_cover_pct, ndwi_mean, ndti_mean, ndci_mean")
          .eq("water_body_id", wb.id)
          .order("acquired_at", { ascending: false })
          .limit(3),
      ]);

    const rRows = readings ?? [];
    const avg = (vals: number[]) =>
      vals.length > 0 ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;

    const tdsVals = rRows.map((r) => Number(r.tds_ppm));
    const turbVals = rRows.map((r) => Number(r.turbidity_ntu));
    const tempVals = rRows.map((r) => Number(r.temp_c));

    const stats = {
      readingCount: rRows.length,
      avgTds: Number(avg(tdsVals).toFixed(0)),
      maxTds: tdsVals.length > 0 ? Number(Math.max(...tdsVals).toFixed(0)) : 0,
      avgTurbidity: Number(avg(turbVals).toFixed(1)),
      maxTurbidity:
        turbVals.length > 0 ? Number(Math.max(...turbVals).toFixed(1)) : 0,
      avgTemp: Number(avg(tempVals).toFixed(1)),
      alertCount: (alerts ?? []).length,
      criticalAlerts: (alerts ?? []).filter((a) => a.severity === "critical").length,
      latestSatellite: satRows?.[0] ?? null,
    };

    const prompt = [
      "Write a concise, objective monthly surface water quality report draft for EcoTrack.",
      "Return ONLY valid JSON: { \"title\": \"...\", \"summary\": \"...\", \"content_md\": \"...\" }",
      "Rules:",
      "- Use ONLY the verified statistics provided below. Do NOT invent extra numbers.",
      "- summary must be 1–2 plain sentences (max 220 chars).",
      "- content_md must be 2–3 clear paragraphs covering readings, alerts, and satellite observations.",
      "",
      `Water body: ${wb.name} (${periodLabel})`,
      `Current WQI: ${wb.wqi}/100 (status: ${wb.status})`,
      `Readings analyzed (30d): ${stats.readingCount}`,
      `TDS: avg ${stats.avgTds} ppm, peak ${stats.maxTds} ppm (CPCB Class C limit <= 500 ppm)`,
      `Turbidity: avg ${stats.avgTurbidity} NTU, peak ${stats.maxTurbidity} NTU (WHO limit <= 5.0 NTU)`,
      `Temperature: avg ${stats.avgTemp} °C`,
      `Alerts (30d): ${stats.alertCount} total (${stats.criticalAlerts} critical)`,
      stats.latestSatellite
        ? `Latest Sentinel-2 pass (${stats.latestSatellite.acquired_at}): extent ${stats.latestSatellite.water_extent_ha} ha, cloud ${stats.latestSatellite.cloud_cover_pct}%, NDWI ${stats.latestSatellite.ndwi_mean ?? "n/a"}, NDTI ${stats.latestSatellite.ndti_mean ?? "n/a"}, NDCI ${stats.latestSatellite.ndci_mean ?? "n/a"}`
        : "Sentinel-2 pass: no recent observation recorded.",
    ].join("\n");

    const aiDraft = await callGeminiJson<{
      title?: string;
      summary?: string;
      content_md?: string;
    }>(prompt);

    if (aiDraft?.title && aiDraft?.summary && aiDraft?.content_md) {
      usedGemini = true;
    }

    const title =
      aiDraft?.title?.trim() || `${wb.name} — ${periodLabel} Water Quality Summary`;
    const summary =
      aiDraft?.summary?.trim() ||
      `Over ${stats.readingCount} readings, ${wb.name} averaged ${stats.avgTds} ppm TDS and ${stats.avgTurbidity} NTU turbidity with WQI ${wb.wqi}/100 and ${stats.alertCount} alerts.`;
    const contentMd =
      aiDraft?.content_md?.trim() ||
      [
        `During ${periodLabel}, EcoTrack analyzed ${stats.readingCount} validated sensor readings for ${wb.name}. Total Dissolved Solids averaged ${stats.avgTds} ppm (peak ${stats.maxTds} ppm) against the CPCB Class C limit of 500 ppm, turbidity averaged ${stats.avgTurbidity} NTU (peak ${stats.maxTurbidity} NTU) against the WHO guideline of 5.0 NTU, and water temperature averaged ${stats.avgTemp} °C.`,
        `The current Water Quality Index (WQI) stands at ${wb.wqi}/100 (${wb.status}). Over the 30-day window, the system recorded ${stats.alertCount} alerts (${stats.criticalAlerts} critical).`,
        stats.latestSatellite
          ? `The most recent Sentinel-2 optical pass on ${stats.latestSatellite.acquired_at} measured a surface water extent of ${stats.latestSatellite.water_extent_ha} ha (${stats.latestSatellite.cloud_cover_pct}% cloud cover), with mean NDWI ${stats.latestSatellite.ndwi_mean ?? "n/a"}, NDTI ${stats.latestSatellite.ndti_mean ?? "n/a"}, and NDCI ${stats.latestSatellite.ndci_mean ?? "n/a"}.`
          : `No recent Sentinel-2 optical pass was recorded during this period.`,
      ].join("\n\n");

    const reportId = `rep-${wb.slug}-${periodKey}`;
    const { error: insErr } = await supabase.from("reports").insert({
      id: reportId,
      slug,
      water_body_id: wb.id,
      period_label: periodLabel,
      title: title.slice(0, 160),
      summary: summary.slice(0, 320),
      content_md: contentMd,
      verified_by_system: true,
      review_status: "pending",
    });

    if (!insErr) {
      created.push(slug);
    }
  }

  if (created.length > 0) {
    await supabase.from("audit_events").insert({
      event: `Generated ${created.length} AI monthly report draft(s) for ${periodLabel}`,
      target: periodKey,
      actor: options?.actorLabel || "Tier-2 GenAI Cron",
      severity: "info",
    });
  }

  return {
    ok: true,
    status: 200,
    created,
    skipped,
    provider: usedGemini ? "gemini" : "fallback",
  };
}

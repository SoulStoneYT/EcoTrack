import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { createClient } from "@/backend/supabase/server";
import { evaluateCompliance } from "@/backend/services/standards";
import { generateLakeExecutiveSummary } from "@/backend/services/genai";
import type { RemediationStep } from "@/frontend/data/mock-ecotrack";

export type ReportRange = "7d" | "30d" | "90d" | "6mo";

const RANGE_META: Record<ReportRange, { days: number; label: string }> = {
  "7d": { days: 7, label: "7 days" },
  "30d": { days: 30, label: "30 days" },
  "90d": { days: 90, label: "90 days" },
  "6mo": { days: 180, label: "6 months" },
};

export function normalizeReportRange(raw: string | null | undefined): ReportRange {
  const val = (raw ?? "30d").toLowerCase().replace(/\s+/g, "");
  if (val === "7d" || val === "7") return "7d";
  if (val === "90d" || val === "90") return "90d";
  if (val === "6mo" || val === "180d" || val === "6m") return "6mo";
  return "30d";
}

function pdfSafe(text: string | null | undefined): string {
  if (!text) return "";
  return String(text)
    .replace(/[—–]/g, "-")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/→/g, "->")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "");
}

function statusRgb(status: string): [number, number, number] {
  const s = status.toLowerCase();
  if (s === "good" || s === "compliant" || s === "approved" || s === "online") {
    return [22, 163, 74];
  }
  if (s === "warning" || s === "24h" || s === "stale") {
    return [217, 119, 6];
  }
  if (s === "critical" || s === "breached" || s === "immediate" || s === "offline") {
    return [220, 38, 38];
  }
  return [100, 116, 139];
}

function fmtDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function ensureSpace(doc: jsPDF, currentY: number, neededMm: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededMm > pageHeight - 18) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawSectionTitle(doc: jsPDF, y: number, num: string, title: string): number {
  const nextY = ensureSpace(doc, y, 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(pdfSafe(`${num}.  ${title}`), 14, nextY);
  doc.setDrawColor(13, 148, 136);
  doc.setLineWidth(0.5);
  doc.line(14, nextY + 2, 196, nextY + 2);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.2);
  doc.line(58, nextY + 2, 196, nextY + 2);
  return nextY + 7;
}

interface VectorChartOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  unit: string;
  limit: number;
  limitLabel: string;
  points: Array<{ iso: string; value: number }>;
}

function drawVectorLineChart(doc: jsPDF, opts: VectorChartOptions) {
  const { x, y, w, h, title, unit, limit, limitLabel, points } = opts;

  // Card background
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, h, 2, 2, "FD");

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(pdfSafe(`${title} (${unit})`), x + 4, y + 6);

  if (points.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("No validated sensor readings in this time window.", x + w / 2, y + h / 2, {
      align: "center",
    });
    return;
  }

  const vals = points.map((p) => p.value);
  const dataMin = Math.min(...vals);
  const dataMax = Math.max(...vals);
  const rawMax = Math.max(dataMax, limit);
  const rawMin = Math.min(dataMin, limit * 0.4, 0);
  const span = Math.max(rawMax - rawMin, 1);
  const yMin = Math.max(0, rawMin - span * 0.08);
  const yMax = rawMax + span * 0.14;
  const ySpan = Math.max(yMax - yMin, 1);

  // Header stats
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    pdfSafe(`Min ${dataMin.toFixed(1)}  |  Max ${dataMax.toFixed(1)}  |  Limit: ${limitLabel}`),
    x + w - 4,
    y + 6,
    { align: "right" }
  );

  // Plot area
  const px = x + 14;
  const py = y + 10;
  const pw = w - 19;
  const ph = h - 18;

  // Horizontal grid + Y labels
  const steps = 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const gy = py + ph - frac * ph;
    const gv = yMin + frac * ySpan;
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.2);
    doc.line(px, gy, px + pw, gy);
    doc.setTextColor(100, 116, 139);
    doc.text(gv >= 100 ? gv.toFixed(0) : gv.toFixed(1), px - 2, gy + 1.1, {
      align: "right",
    });
  }

  // Axis frame
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(px, py, px, py + ph);
  doc.line(px, py + ph, px + pw, py + ph);

  const mapX = (i: number) =>
    points.length === 1 ? px + pw / 2 : px + (i / (points.length - 1)) * pw;
  const mapY = (v: number) => py + ph - ((v - yMin) / ySpan) * ph;

  // Limit dashed line
  if (limit >= yMin && limit <= yMax) {
    const ly = mapY(limit);
    doc.setDrawColor(220, 38, 38);
    doc.setLineWidth(0.35);
    doc.setLineDashPattern([1.8, 1.3], 0);
    doc.line(px, ly, px + pw, ly);
    doc.setLineDashPattern([], 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.setTextColor(220, 38, 38);
    doc.text(pdfSafe(limitLabel), px + pw - 1, Math.max(py + 3, ly - 1), {
      align: "right",
    });
  }

  // Area fill polygon (soft sky tint)
  if (points.length > 1) {
    doc.setFillColor(224, 242, 254);
    const poly: Array<[number, number]> = [[mapX(0), py + ph]];
    for (let i = 0; i < points.length; i++) {
      poly.push([mapX(i), mapY(points[i].value)]);
    }
    poly.push([mapX(points.length - 1), py + ph]);

    const lines: Array<[number, number]> = [];
    for (let i = 1; i < poly.length; i++) {
      lines.push([poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]]);
    }
    doc.lines(lines, poly[0][0], poly[0][1], [1, 1], "F", true);
  }

  // Stroke line
  doc.setDrawColor(2, 132, 199);
  doc.setLineWidth(0.55);
  for (let i = 1; i < points.length; i++) {
    doc.line(
      mapX(i - 1),
      mapY(points[i - 1].value),
      mapX(i),
      mapY(points[i].value)
    );
  }

  // Dots (skip overcrowding if > 28 points)
  const stride = Math.max(1, Math.ceil(points.length / 26));
  for (let i = 0; i < points.length; i++) {
    const isEnd = i === 0 || i === points.length - 1;
    const isBreach = points[i].value > limit;
    if (!isEnd && !isBreach && i % stride !== 0) continue;
    const cx = mapX(i);
    const cy = mapY(points[i].value);
    if (isBreach) {
      doc.setFillColor(220, 38, 38);
    } else {
      doc.setFillColor(2, 132, 199);
    }
    doc.circle(cx, cy, isBreach ? 0.95 : 0.7, "F");
  }

  // X-axis labels (start, mid, end)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(fmtDateShort(points[0].iso), px, py + ph + 4.2, { align: "left" });
  if (points.length >= 3) {
    const midIdx = Math.floor(points.length / 2);
    doc.text(fmtDateShort(points[midIdx].iso), mapX(midIdx), py + ph + 4.2, {
      align: "center",
    });
  }
  if (points.length >= 2) {
    doc.text(
      fmtDateShort(points[points.length - 1].iso),
      px + pw,
      py + ph + 4.2,
      { align: "right" }
    );
  }
}

export interface GeneratedPdfResult {
  filename: string;
  buffer: Uint8Array;
  waterBodyName: string;
  provider: "gemini" | "fallback";
}

export async function buildLakePdfReport(
  slug: string,
  range: ReportRange,
  options?: { useAi?: boolean }
): Promise<GeneratedPdfResult | null> {
  const supabase = await createClient();
  const rangeMeta = RANGE_META[range];
  const sinceIso = new Date(
    Date.now() - rangeMeta.days * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: wb } = await supabase
    .from("water_bodies")
    .select(
      "id, slug, name, type, location, state, status, source_type, freshness, wqi, lat, lng, tds_max_ppm, turbidity_max_ntu, temp_max_c, primary_node_id, updated_at"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!wb) return null;

  const [{ data: readings }, { data: satRows }, { data: alertRows }, { data: nodeRows }, { data: planRow }] =
    await Promise.all([
      supabase
        .from("sensor_readings")
        .select("tds_ppm, turbidity_ntu, temp_c, calibration_status, recorded_at")
        .eq("water_body_id", wb.id)
        .eq("is_valid", true)
        .gte("recorded_at", sinceIso)
        .order("recorded_at", { ascending: true })
        .limit(1000),
      supabase
        .from("satellite_observations")
        .select(
          "scene_id, acquired_at, water_extent_ha, cloud_cover_pct, ndwi_mean, ndti_mean, ndci_mean"
        )
        .eq("water_body_id", wb.id)
        .order("acquired_at", { ascending: false })
        .limit(6),
      supabase
        .from("alerts")
        .select("id, severity, title, body, ml_model, ml_label, ml_score, ml_delta, created_at")
        .eq("water_body_id", wb.id)
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("esp32_nodes")
        .select(
          "id, status, rssi_dbm, battery_volts, buffered_queue, firmware_version, last_seen, calibrated_at, sampling_interval, active_probes"
        )
        .eq("water_body_id", wb.id),
      supabase
        .from("remediation_plans")
        .select("id, status, generated_by, steps, created_at")
        .eq("water_body_id", wb.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  // If selected range has no rows, fall back to latest 60 readings overall so charts are informative
  let validReadings = readings ?? [];
  let effectiveRangeLabel = rangeMeta.label;
  if (validReadings.length === 0) {
    const { data: fallbackRows } = await supabase
      .from("sensor_readings")
      .select("tds_ppm, turbidity_ntu, temp_c, calibration_status, recorded_at")
      .eq("water_body_id", wb.id)
      .eq("is_valid", true)
      .order("recorded_at", { ascending: false })
      .limit(60);
    if (fallbackRows && fallbackRows.length > 0) {
      validReadings = [...fallbackRows].reverse();
      effectiveRangeLabel = `${rangeMeta.label} (showing latest ${validReadings.length} records)`;
    }
  }

  const tdsVals = validReadings.map((r) => Number(r.tds_ppm));
  const turbVals = validReadings.map((r) => Number(r.turbidity_ntu));
  const tempVals = validReadings.map((r) => Number(r.temp_c));
  const avg = (arr: number[]) =>
    arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;

  const latestReading = validReadings[validReadings.length - 1] ?? null;
  const sampleForCompliance = latestReading
    ? {
        tds_ppm: Number(latestReading.tds_ppm),
        turbidity_ntu: Number(latestReading.turbidity_ntu),
        temp_c: Number(latestReading.temp_c),
      }
    : { tds_ppm: 0, turbidity_ntu: 0, temp_c: 0 };

  const compliance = evaluateCompliance(sampleForCompliance, wb);

  const tdsLimit = Math.min(Number(wb.tds_max_ppm ?? 500), 500);
  const turbLimit = Math.min(Number(wb.turbidity_max_ntu ?? 5.0), 5.0);
  const tempLimit = Math.min(Number(wb.temp_max_c ?? 35.0), 35.0);

  const safeCount = validReadings.filter(
    (r) =>
      Number(r.tds_ppm) <= tdsLimit &&
      Number(r.turbidity_ntu) <= turbLimit &&
      Number(r.temp_c) <= tempLimit
  ).length;
  const safePct =
    validReadings.length > 0
      ? Math.round((safeCount / validReadings.length) * 100)
      : 0;

  const latestSat = satRows?.[0] ?? null;
  const primaryNode = nodeRows?.[0] ?? null;

  const satelliteSummary = latestSat
    ? `Latest Sentinel-2 pass (${latestSat.acquired_at}) recorded ${latestSat.water_extent_ha} ha surface extent (${latestSat.cloud_cover_pct}% cloud cover), NDWI ${latestSat.ndwi_mean ?? "n/a"}, NDTI ${latestSat.ndti_mean ?? "n/a"}, and NDCI ${latestSat.ndci_mean ?? "n/a"}.`
    : "No Sentinel-2 optical observations are stored yet for this water body.";

  const nodeSummary = primaryNode
    ? `Primary ESP32 node ${primaryNode.id} is ${primaryNode.status} (RSSI ${primaryNode.rssi_dbm} dBm, battery ${Number(primaryNode.battery_volts).toFixed(2)}V, FW ${primaryNode.firmware_version}).`
    : "No active ESP32 hardware node is currently linked (satellite-only monitoring).";

  const statsSummary = {
    avgTds: Number(avg(tdsVals).toFixed(0)),
    minTds: tdsVals.length > 0 ? Number(Math.min(...tdsVals).toFixed(0)) : 0,
    maxTds: tdsVals.length > 0 ? Number(Math.max(...tdsVals).toFixed(0)) : 0,
    avgTurbidity: Number(avg(turbVals).toFixed(1)),
    minTurbidity:
      turbVals.length > 0 ? Number(Math.min(...turbVals).toFixed(1)) : 0,
    maxTurbidity:
      turbVals.length > 0 ? Number(Math.max(...turbVals).toFixed(1)) : 0,
    avgTemp: Number(avg(tempVals).toFixed(1)),
    minTemp: tempVals.length > 0 ? Number(Math.min(...tempVals).toFixed(1)) : 0,
    maxTemp: tempVals.length > 0 ? Number(Math.max(...tempVals).toFixed(1)) : 0,
  };

  const alertsList = alertRows ?? [];
  const criticalAlerts = alertsList.filter((a) => a.severity === "critical").length;

  const useAi = options?.useAi !== false;
  const narrative = useAi
    ? await generateLakeExecutiveSummary({
        waterBodyName: wb.name,
        type: wb.type,
        location: `${wb.location}, ${wb.state}`,
        rangeLabel: effectiveRangeLabel,
        wqi: wb.wqi,
        status: wb.status,
        readingCount: validReadings.length,
        safePct,
        ...statsSummary,
        alertCount: alertsList.length,
        criticalAlerts,
        complianceSummary: compliance.checks
          .map((c) => `${c.parameter} ${c.measured} (${c.status})`)
          .join(", "),
        satelliteSummary,
        nodeSummary,
      })
    : {
        headline: `${wb.name} recorded WQI ${wb.wqi}/100 (${wb.status}) across ${validReadings.length} validated readings.`,
        paragraphs: [
          `This snapshot summarizes ${validReadings.length} readings for ${wb.name} over ${effectiveRangeLabel}. ${safePct}% of readings complied with CPCB Class C and WHO baseline limits.`,
          satelliteSummary,
          nodeSummary,
        ],
        recommendations: [
          "Continue scheduled sensor calibration and optical pass verification.",
          "Inspect flagged threshold breaches inside EcoTrack Admin Review Queue.",
          "Download the AI-enabled report whenever preparing stakeholder advisories.",
        ],
        provider: "fallback" as const,
        generatedBy: "Verified System Summary (CPCB / WHO Grounded)",
      };

  // Downsample time-series points to <= 48 clean points for crisp vector charts
  const bucketCount = Math.min(48, validReadings.length);
  const chartPoints: Array<{ iso: string; tds: number; turb: number; temp: number }> = [];
  if (bucketCount > 0) {
    const step = validReadings.length / bucketCount;
    for (let i = 0; i < bucketCount; i++) {
      const start = Math.floor(i * step);
      const end = Math.max(start + 1, Math.floor((i + 1) * step));
      const slice = validReadings.slice(start, end);
      chartPoints.push({
        iso: slice[slice.length - 1].recorded_at,
        tds: avg(slice.map((r) => Number(r.tds_ppm))),
        turb: avg(slice.map((r) => Number(r.turbidity_ntu))),
        temp: avg(slice.map((r) => Number(r.temp_c))),
      });
    }
  }

  // =========================================================================
  // BUILD PDF DOCUMENT
  // =========================================================================
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const generatedAtStr = fmtDateTime(new Date().toISOString());
  const reportCode = `ECO-${wb.slug.toUpperCase().slice(0, 12)}-${range.toUpperCase()}`;

  // Top dark navy header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, "F");
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 34, 210, 2.2, "F");

  // Brand dot + wordmark
  doc.setFillColor(16, 185, 129);
  doc.circle(18, 13, 3.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text("EcoTrack", 24, 14.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text("WATER QUALITY ASSESSMENT REPORT", 24, 19.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(255, 255, 255);
  doc.text(pdfSafe(wb.name), 14, 29);

  // Right metadata in banner
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225);
  doc.text(pdfSafe(`Report ID: ${reportCode}`), 196, 12, { align: "right" });
  doc.text(pdfSafe(`Period: ${effectiveRangeLabel}`), 196, 16.5, { align: "right" });
  doc.text(pdfSafe(`Generated: ${generatedAtStr}`), 196, 21, { align: "right" });
  doc.text(pdfSafe(`Source: ${wb.source_type}`), 196, 25.5, { align: "right" });

  let y = 44;

  // WQI Hero Card + Lake Metadata Strip
  const wqiColor = statusRgb(wb.status);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, y, 48, 27, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("WATER QUALITY INDEX", 38, y + 6.5, { align: "center" });
  doc.setFontSize(22);
  doc.setTextColor(wqiColor[0], wqiColor[1], wqiColor[2]);
  doc.text(`${wb.wqi}`, 38, y + 17.5, { align: "center" });
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`/ 100   ${wb.status.toUpperCase()}`, 38, y + 23.2, {
    align: "center",
  });

  // Lake profile grid on right
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(66, y, 130, 27, 2, 2, "FD");
  const metaItems: Array<[string, string, number, number]> = [
    ["Type", wb.type, 70, y + 7],
    ["Location", `${wb.location}, ${wb.state}`, 114, y + 7],
    ["Coordinates", `${Number(wb.lat).toFixed(4)}, ${Number(wb.lng).toFixed(4)}`, 70, y + 16],
    ["Primary Node", wb.primary_node_id || "Satellite only", 114, y + 16],
    ["Readings Analyzed", `${validReadings.length} (${safePct}% safe)`, 70, y + 23.5],
    ["Alerts (Recent)", `${alertsList.length} (${criticalAlerts} critical)`, 114, y + 23.5],
  ];
  for (const [label, val, mx, my] of metaItems) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), mx, my - 2.6);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafe(val), mx, my + 0.8);
  }

  y += 35;

  // Section 1: AI Executive Summary
  y = drawSectionTitle(doc, y, "1", "Executive Summary & AI Assessment");
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(153, 246, 228);
  doc.roundedRect(14, y, 182, 11, 1.5, 1.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 118, 110);
  const headlineLines = doc.splitTextToSize(pdfSafe(narrative.headline), 174);
  doc.text(headlineLines.slice(0, 2), 18, y + 6.5);
  y += 15;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  for (const para of narrative.paragraphs) {
    const lines = doc.splitTextToSize(pdfSafe(para), 182);
    y = ensureSpace(doc, y, lines.length * 4 + 3);
    doc.text(lines, 14, y);
    y += lines.length * 4 + 2.5;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  y = ensureSpace(doc, y, 16);
  doc.text("Recommended Priorities:", 14, y + 1);
  y += 4.8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  for (const rec of narrative.recommendations) {
    const rLines = doc.splitTextToSize(pdfSafe(`- ${rec}`), 178);
    y = ensureSpace(doc, y, rLines.length * 3.8 + 1);
    doc.text(rLines, 17, y);
    y += rLines.length * 3.8 + 1;
  }

  doc.setFont("helvetica", "italic");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(pdfSafe(`Generated by: ${narrative.generatedBy}`), 14, y + 2);
  y += 9;

  // Section 2: Key Parameter Summary Cards
  y = drawSectionTitle(doc, y, "2", "Key Parameter Statistics");
  const cardW = 58;
  const kpiCards = [
    {
      label: "TDS (ppm)",
      latest: latestReading ? `${Number(latestReading.tds_ppm).toFixed(0)}` : "-",
      sub: `Avg ${statsSummary.avgTds} | Min ${statsSummary.minTds} | Max ${statsSummary.maxTds}`,
      limit: `CPCB Class C <= ${tdsLimit} ppm`,
      breach: latestReading ? Number(latestReading.tds_ppm) > tdsLimit : false,
    },
    {
      label: "Turbidity (NTU)",
      latest: latestReading ? `${Number(latestReading.turbidity_ntu).toFixed(1)}` : "-",
      sub: `Avg ${statsSummary.avgTurbidity} | Min ${statsSummary.minTurbidity} | Max ${statsSummary.maxTurbidity}`,
      limit: `WHO Guideline <= ${turbLimit.toFixed(1)} NTU`,
      breach: latestReading ? Number(latestReading.turbidity_ntu) > turbLimit : false,
    },
    {
      label: "Temperature (deg C)",
      latest: latestReading ? `${Number(latestReading.temp_c).toFixed(1)}` : "-",
      sub: `Avg ${statsSummary.avgTemp} | Min ${statsSummary.minTemp} | Max ${statsSummary.maxTemp}`,
      limit: `CPCB Limit <= ${tempLimit.toFixed(1)} deg C`,
      breach: latestReading ? Number(latestReading.temp_c) > tempLimit : false,
    },
  ];
  y = ensureSpace(doc, y, 26);
  kpiCards.forEach((c, idx) => {
    const cx = 14 + idx * (cardW + 4);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(c.breach ? 220 : 226, c.breach ? 38 : 232, c.breach ? 38 : 240);
    doc.roundedRect(cx, y, cardW, 22, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(c.label.toUpperCase(), cx + 3.5, y + 5.5);
    doc.setFontSize(14);
    doc.setTextColor(c.breach ? 220 : 15, c.breach ? 38 : 23, c.breach ? 38 : 42);
    doc.text(c.latest, cx + 3.5, y + 12.2);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(71, 85, 105);
    doc.text(pdfSafe(c.sub), cx + 3.5, y + 16.5);
    doc.setTextColor(c.breach ? 220 : 13, c.breach ? 38 : 148, c.breach ? 38 : 136);
    doc.text(pdfSafe(c.limit), cx + 3.5, y + 20.1);
  });
  y += 29;

  // Section 3: Time-Series Charts (Vector)
  y = drawSectionTitle(doc, y, "3", `Historical Sensor Trends (${effectiveRangeLabel})`);
  const charts: VectorChartOptions[] = [
    {
      x: 14,
      y: 0,
      w: 182,
      h: 48,
      title: "Total Dissolved Solids (TDS)",
      unit: "ppm",
      limit: tdsLimit,
      limitLabel: `CPCB ${tdsLimit} ppm`,
      points: chartPoints.map((p) => ({ iso: p.iso, value: p.tds })),
    },
    {
      x: 14,
      y: 0,
      w: 182,
      h: 48,
      title: "Turbidity",
      unit: "NTU",
      limit: turbLimit,
      limitLabel: `WHO ${turbLimit.toFixed(1)} NTU`,
      points: chartPoints.map((p) => ({ iso: p.iso, value: p.turb })),
    },
    {
      x: 14,
      y: 0,
      w: 182,
      h: 48,
      title: "Water Temperature",
      unit: "deg C",
      limit: tempLimit,
      limitLabel: `Limit ${tempLimit.toFixed(1)} deg C`,
      points: chartPoints.map((p) => ({ iso: p.iso, value: p.temp })),
    },
  ];
  for (const ch of charts) {
    y = ensureSpace(doc, y, ch.h + 5);
    drawVectorLineChart(doc, { ...ch, y });
    y += ch.h + 5;
  }

  // Section 4: CPCB / WHO Standards Compliance Table
  y = drawSectionTitle(doc, y, "4", "Regulatory Standards Compliance (CPCB / WHO)");
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [["Parameter", "Latest Measured", "Official Limit", "Standard", "Ratio", "Status"]],
    body: compliance.checks.map((c) => [
      pdfSafe(c.parameter),
      pdfSafe(c.measured),
      pdfSafe(c.limitLabel),
      pdfSafe(c.standard),
      `${c.ratio}x`,
      c.status,
    ]),
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 5) {
        const val = String(data.cell.raw ?? "");
        const rgb = statusRgb(val);
        data.cell.styles.textColor = rgb;
        data.cell.styles.fontStyle = "bold";
      }
    },
  });
  y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 25;
  y += 8;

  // Section 5: Sentinel-2 Satellite Observations
  y = drawSectionTitle(doc, y, "5", "Sentinel-2 Satellite Optical Observations");
  if (satRows && satRows.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [["Date", "Water Extent (ha)", "Cloud %", "NDWI (Water)", "NDTI (Turbidity)", "NDCI (Chlorophyll)"]],
      body: satRows.map((s) => [
        pdfSafe(s.acquired_at),
        String(s.water_extent_ha),
        `${s.cloud_cover_pct}%`,
        s.ndwi_mean !== null ? Number(s.ndwi_mean).toFixed(3) : "-",
        s.ndti_mean !== null ? Number(s.ndti_mean).toFixed(3) : "-",
        s.ndci_mean !== null ? Number(s.ndci_mean).toFixed(3) : "-",
      ]),
      styles: { fontSize: 8, cellPadding: 2.4 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 20;
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "Note: Sentinel-2 optical indices are derived surface indicators, not direct laboratory measurements of TDS or turbidity.",
      14,
      y + 4
    );
    y += 9;
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text("No Sentinel-2 passes recorded yet for this water body.", 14, y + 3);
    y += 9;
  }

  // Section 6: Alerts, ML Anomalies & Remediation Plan
  y = drawSectionTitle(doc, y, "6", "Recent Alerts, ML Anomalies & Remediation Plan");
  if (alertsList.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [["Timestamp", "Severity", "Alert", "ML Anomaly"]],
      body: alertsList.map((a) => [
        fmtDateTime(a.created_at),
        a.severity.toUpperCase(),
        pdfSafe(a.title),
        a.ml_label ? pdfSafe(`${a.ml_label} (${Number(a.ml_score ?? 0).toFixed(2)})`) : "-",
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      didParseCell(data) {
        if (data.section === "body" && data.column.index === 1) {
          data.cell.styles.textColor = statusRgb(String(data.cell.raw ?? ""));
          data.cell.styles.fontStyle = "bold";
        }
      },
    });
    y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 20;
    y += 6;
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text("No threshold or anomaly alerts recorded for this water body.", 14, y + 2);
    y += 8;
  }

  const planSteps = Array.isArray(planRow?.steps)
    ? (planRow.steps as RemediationStep[])
    : [];
  if (planSteps.length > 0) {
    y = ensureSpace(doc, y, 24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      pdfSafe(
        `Latest Remediation Plan (${planRow?.status ?? "draft"} - ${planRow?.generated_by ?? "Tier-2 AI"})`
      ),
      14,
      y
    );
    y += 3;
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [["#", "Priority", "Assignee", "Action"]],
      body: planSteps.map((s) => [
        String(s.step),
        pdfSafe(s.priority),
        pdfSafe(s.assignee),
        pdfSafe(s.action),
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: [13, 148, 136], textColor: [255, 255, 255] },
      columnStyles: { 0: { cellWidth: 8 }, 1: { cellWidth: 26 }, 2: { cellWidth: 24 } },
    });
    y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 20;
    y += 8;
  }

  // Section 7: ESP32 Sensor Node Health
  y = drawSectionTitle(doc, y, "7", "ESP32 Hardware Node Health & Calibration");
  if (nodeRows && nodeRows.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [["Node ID", "Status", "RSSI", "Battery", "Firmware", "Interval", "Last Calibrated", "Buffered"]],
      body: nodeRows.map((n) => [
        pdfSafe(n.id),
        n.status.toUpperCase(),
        `${n.rssi_dbm} dBm`,
        `${Number(n.battery_volts).toFixed(2)}V`,
        pdfSafe(n.firmware_version),
        pdfSafe(n.sampling_interval),
        n.calibrated_at ? fmtDateShort(n.calibrated_at) : "-",
        String(n.buffered_queue),
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
      didParseCell(data) {
        if (data.section === "body" && data.column.index === 1) {
          data.cell.styles.textColor = statusRgb(String(data.cell.raw ?? ""));
          data.cell.styles.fontStyle = "bold";
        }
      },
    });
    y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 18;
    y += 8;
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text("No physical ESP32 nodes attached to this water body.", 14, y + 2);
    y += 8;
  }

  // Section 8: Historical Readings Log (latest 60 rows)
  y = drawSectionTitle(doc, y, "8", "Historical Sensor Readings Log (Latest 60)");
  const recentRows = [...validReadings].reverse().slice(0, 60);
  if (recentRows.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [["Recorded At", "TDS (ppm)", "Turbidity (NTU)", "Temp (deg C)", "Calibration", "Status"]],
      body: recentRows.map((r) => {
        const tds = Number(r.tds_ppm);
        const turb = Number(r.turbidity_ntu);
        const temp = Number(r.temp_c);
        const breached = tds > tdsLimit || turb > turbLimit || temp > tempLimit;
        return [
          fmtDateTime(r.recorded_at),
          tds.toFixed(0),
          turb.toFixed(1),
          temp.toFixed(1),
          pdfSafe(r.calibration_status),
          breached ? "Breached" : "Compliant",
        ];
      }),
      styles: { fontSize: 7.2, cellPadding: 1.9 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      didParseCell(data) {
        if (data.section === "body" && data.column.index === 5) {
          data.cell.styles.textColor = statusRgb(String(data.cell.raw ?? ""));
          data.cell.styles.fontStyle = "bold";
        }
      },
    });
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text("No validated sensor readings available yet.", 14, y + 2);
  }

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const ph = doc.internal.pageSize.getHeight();
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(14, ph - 12, 196, ph - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "EcoTrack Water Quality Report  |  Numeric metrics verified against Supabase  |  CPCB Class C & WHO Guidelines",
      14,
      ph - 7.5
    );
    doc.text(`Page ${p} of ${totalPages}`, 196, ph - 7.5, { align: "right" });
  }

  const arrayBuffer = doc.output("arraybuffer");
  const dateTag = new Date().toISOString().slice(0, 10);
  return {
    filename: `ecotrack-${wb.slug}-${range}-${dateTag}.pdf`,
    buffer: new Uint8Array(arrayBuffer),
    waterBodyName: wb.name,
    provider: narrative.provider,
  };
}

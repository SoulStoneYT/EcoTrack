/**
 * Client for EcoTrack's Stage 6 Tier-1 Predictive ML FastAPI microservice
 * (`ml-service/`): weighted WQI scoring + Isolation Forest anomaly detection.
 * Includes a deterministic fallback so ingestion never breaks when the ML host sleeps.
 */

export interface MlReadingPoint {
  tds_ppm: number;
  turbidity_ntu: number;
  temp_c: number;
}

export interface WqiPrediction {
  wqi: number;
  category: "Good" | "Moderate" | "Poor" | "Critical";
  status: "good" | "warning" | "critical";
  source: "fastapi" | "fallback";
}

export interface AnomalyPrediction {
  model: string;
  is_anomaly: boolean;
  score: number;
  label: string;
  delta: string;
  source: "fastapi" | "fallback";
}

function clamp(v: number, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, v));
}

function computeWqiFallback(r: MlReadingPoint): WqiPrediction {
  const qTds =
    r.tds_ppm <= 250
      ? 100
      : r.tds_ppm <= 500
        ? 100 - ((r.tds_ppm - 250) / 250) * 30
        : clamp(70 - ((r.tds_ppm - 500) / 500) * 70);
  const qTurb =
    r.turbidity_ntu <= 1
      ? 100
      : r.turbidity_ntu <= 5
        ? 100 - ((r.turbidity_ntu - 1) / 4) * 30
        : clamp(70 - ((r.turbidity_ntu - 5) / 10) * 70);
  const tempDev = Math.abs(r.temp_c - 24);
  const qTemp = tempDev <= 3 ? 100 : clamp(100 - (tempDev - 3) * 8);

  const wqi = Math.round(clamp(0.45 * qTds + 0.4 * qTurb + 0.15 * qTemp));
  const category =
    wqi >= 80 ? "Good" : wqi >= 60 ? "Moderate" : wqi >= 40 ? "Poor" : "Critical";
  const status = wqi >= 80 ? "good" : wqi >= 40 ? "warning" : "critical";
  return { wqi, category, status, source: "fallback" };
}

function getBaseUrl(): string | null {
  const url = process.env.ML_SERVICE_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

export async function pingMlService(): Promise<"online" | "offline" | "unconfigured"> {
  const baseUrl = getBaseUrl();
  if (!baseUrl) return "unconfigured";

  try {
    const res = await fetch(`${baseUrl}/health`, {
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    return res.ok ? "online" : "offline";
  } catch {
    return "offline";
  }
}

export async function predictWqi(reading: MlReadingPoint): Promise<WqiPrediction> {
  const baseUrl = getBaseUrl();
  if (!baseUrl) return computeWqiFallback(reading);

  try {
    const res = await fetch(`${baseUrl}/predict/wqi`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reading),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return computeWqiFallback(reading);
    const data = (await res.json()) as {
      wqi: number;
      category: WqiPrediction["category"];
      status: WqiPrediction["status"];
    };
    return { ...data, source: "fastapi" };
  } catch {
    return computeWqiFallback(reading);
  }
}

export async function detectAnomaly(
  current: MlReadingPoint,
  history: MlReadingPoint[]
): Promise<AnomalyPrediction> {
  const baseUrl = getBaseUrl();

  if (baseUrl) {
    try {
      const res = await fetch(`${baseUrl}/predict/anomaly`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, history, contamination: 0.05 }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const data = (await res.json()) as Omit<AnomalyPrediction, "source">;
        return { ...data, source: "fastapi" };
      }
    } catch {
      // Fall through to deterministic fallback below
    }
  }

  const spike = current.tds_ppm > 600 || current.turbidity_ntu > 10;
  return {
    model: "Isolation Forest (Fallback Guard)",
    is_anomaly: spike,
    score: spike ? 0.89 : 0.14,
    label: spike ? "Chemical Dumping Anomaly" : "Normal",
    delta: `TDS ${Math.round(current.tds_ppm)} ppm · Turb ${current.turbidity_ntu.toFixed(1)} NTU`,
    source: "fallback",
  };
}

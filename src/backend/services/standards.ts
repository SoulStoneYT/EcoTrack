import { createAdminClient } from "@/backend/supabase/admin";

/**
 * Deterministic CPCB Class C & WHO surface water compliance engine.
 * Threshold evaluations happen strictly in code so an LLM never invents or misstates limits.
 */

export interface WaterQualityLimits {
  tds_max_ppm?: number | null;
  turbidity_max_ntu?: number | null;
  temp_max_c?: number | null;
}

export interface ReadingSample {
  tds_ppm: number;
  turbidity_ntu: number;
  temp_c: number;
}

export interface EvaluatedComplianceCheck {
  parameter: string;
  measured: string;
  limitLabel: string;
  standard: "WHO" | "CPCB Class C";
  status: "Breached" | "Compliant";
  numericValue: number;
  numericLimit: number;
  ratio: number;
}

export interface ComplianceEvaluation {
  checks: EvaluatedComplianceCheck[];
  hasBreach: boolean;
  breachedCount: number;
  breachedParameters: string[];
}

/** Official default baseline limits for Indian inland surface water (CPCB Class C) and WHO turbidity guideline. */
export const DEFAULT_STANDARDS = {
  tdsMaxPpm: 500,
  turbidityMaxNtu: 5.0,
  tempMaxC: 35.0,
} as const;

export function evaluateCompliance(
  reading: ReadingSample,
  limits?: WaterQualityLimits
): ComplianceEvaluation {
  const tdsLimit =
    limits?.tds_max_ppm && Number.isFinite(limits.tds_max_ppm)
      ? Math.min(Number(limits.tds_max_ppm), DEFAULT_STANDARDS.tdsMaxPpm)
      : DEFAULT_STANDARDS.tdsMaxPpm;
  const turbLimit =
    limits?.turbidity_max_ntu && Number.isFinite(limits.turbidity_max_ntu)
      ? Math.min(Number(limits.turbidity_max_ntu), DEFAULT_STANDARDS.turbidityMaxNtu)
      : DEFAULT_STANDARDS.turbidityMaxNtu;
  const tempLimit =
    limits?.temp_max_c && Number.isFinite(limits.temp_max_c)
      ? Math.min(Number(limits.temp_max_c), DEFAULT_STANDARDS.tempMaxC)
      : DEFAULT_STANDARDS.tempMaxC;

  const checks: EvaluatedComplianceCheck[] = [
    {
      parameter: "TDS",
      measured: `${reading.tds_ppm.toFixed(0)} ppm`,
      limitLabel: `<= ${tdsLimit.toFixed(0)} ppm`,
      standard: "CPCB Class C",
      status: reading.tds_ppm > tdsLimit ? "Breached" : "Compliant",
      numericValue: reading.tds_ppm,
      numericLimit: tdsLimit,
      ratio: Number((reading.tds_ppm / tdsLimit).toFixed(2)),
    },
    {
      parameter: "Turbidity",
      measured: `${reading.turbidity_ntu.toFixed(1)} NTU`,
      limitLabel: `<= ${turbLimit.toFixed(1)} NTU`,
      standard: "WHO",
      status: reading.turbidity_ntu > turbLimit ? "Breached" : "Compliant",
      numericValue: reading.turbidity_ntu,
      numericLimit: turbLimit,
      ratio: Number((reading.turbidity_ntu / turbLimit).toFixed(2)),
    },
    {
      parameter: "Temperature",
      measured: `${reading.temp_c.toFixed(1)} °C`,
      limitLabel: `<= ${tempLimit.toFixed(1)} °C`,
      standard: "CPCB Class C",
      status: reading.temp_c > tempLimit ? "Breached" : "Compliant",
      numericValue: reading.temp_c,
      numericLimit: tempLimit,
      ratio: Number((reading.temp_c / tempLimit).toFixed(2)),
    },
  ];

  const breached = checks.filter((c) => c.status === "Breached");
  return {
    checks,
    hasBreach: breached.length > 0,
    breachedCount: breached.length,
    breachedParameters: breached.map((c) => c.parameter),
  };
}

/** Inserts deterministic compliance evaluation rows into `public.compliance_checks`. */
export async function persistComplianceChecks(
  alertId: string,
  waterBodyId: string,
  evaluation: ComplianceEvaluation
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = createAdminClient();
    const rows = evaluation.checks.map((c) => ({
      alert_id: alertId,
      water_body_id: waterBodyId,
      parameter: c.parameter,
      measured: c.measured,
      limit_label: c.limitLabel,
      standard: c.standard,
      status: c.status,
    }));

    const { error } = await supabase.from("compliance_checks").insert(rows);
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save compliance checks.",
    };
  }
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FilterChip, SourceTag } from "@/frontend/components/ui/Chips";
import type { SatelliteTrendPoint } from "@/backend/services/satellite";

type OpticalMetric = "ndwi" | "ndti" | "ndci" | "extent";

const METRIC_CONFIG: Record<
  OpticalMetric,
  {
    label: string;
    shortLabel: string;
    unit: string;
    decimals: number;
    description: string;
    getValue: (p: SatelliteTrendPoint) => number | null;
  }
> = {
  ndwi: {
    label: "NDWI (Water Extent)",
    shortLabel: "NDWI",
    unit: "",
    decimals: 3,
    description: "Higher values indicate stronger open-water presence.",
    getValue: (p) => p.ndwiMean,
  },
  ndti: {
    label: "NDTI (Turbidity Proxy)",
    shortLabel: "NDTI",
    unit: "",
    decimals: 3,
    description: "Higher values indicate more suspended sediment or murkiness.",
    getValue: (p) => p.ndtiMean,
  },
  ndci: {
    label: "NDCI (Chlorophyll Proxy)",
    shortLabel: "NDCI",
    unit: "",
    decimals: 3,
    description: "Higher values indicate elevated algae or chlorophyll concentration.",
    getValue: (p) => p.ndciMean,
  },
  extent: {
    label: "Surface Area (ha)",
    shortLabel: "Area",
    unit: " ha",
    decimals: 1,
    description: "Estimated open-water surface area from Sentinel-2 NDWI pixels.",
    getValue: (p) => (p.waterExtentHa > 0 ? p.waterExtentHa : null),
  },
};

export function OpticalTrendCard({
  series,
  waterBodyName,
  title = "Optical Satellite Trends",
}: {
  series: SatelliteTrendPoint[];
  waterBodyName: string;
  title?: string;
}) {
  const [metric, setMetric] = React.useState<OpticalMetric>("ndwi");
  const gradientId = React.useId().replace(/:/g, "");
  const cfg = METRIC_CONFIG[metric];

  const chartPoints = React.useMemo(() => {
    return series
      .map((pt) => {
        const val = cfg.getValue(pt);
        if (val === null || !Number.isFinite(val)) return null;
        return {
          ...pt,
          value: Number(val.toFixed(cfg.decimals)),
        };
      })
      .filter((p): p is SatelliteTrendPoint & { value: number } => p !== null);
  }, [series, cfg]);

  const latest = chartPoints[chartPoints.length - 1] ?? null;
  const previous = chartPoints.length >= 2 ? chartPoints[chartPoints.length - 2] : null;
  const delta =
    latest && previous
      ? Number((latest.value - previous.value).toFixed(cfg.decimals))
      : null;
  const avgVal =
    chartPoints.length > 0
      ? chartPoints.reduce((s, p) => s + p.value, 0) / chartPoints.length
      : null;

  return (
    <div className="rounded-lg border border-border-default bg-bg-surface p-5 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="font-display text-lg font-semibold text-text-primary">
            {title}
          </h3>
          <SourceTag>Derived from Sentinel-2</SourceTag>
        </div>
        <Link
          href="/satellite"
          className="text-xs font-medium text-text-link hover:underline"
        >
          Open imagery →
        </Link>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Optical index metric">
        {(["ndwi", "ndti", "ndci", "extent"] as OpticalMetric[]).map((m) => (
          <FilterChip
            key={m}
            active={metric === m}
            onClick={() => setMetric(m)}
          >
            {METRIC_CONFIG[m].label}
          </FilterChip>
        ))}
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg bg-bg-page px-3 py-2">
          <div className="text-[11px] text-text-secondary">Latest ({cfg.shortLabel})</div>
          <div className="font-mono text-sm font-bold text-text-primary">
            {latest ? `${latest.value.toFixed(cfg.decimals)}${cfg.unit}` : "—"}
          </div>
        </div>
        <div className="rounded-lg bg-bg-page px-3 py-2">
          <div className="text-[11px] text-text-secondary">vs Previous Pass</div>
          <div
            className={[
              "font-mono text-sm font-bold",
              delta === null
                ? "text-text-secondary"
                : delta > 0
                  ? "text-text-link"
                  : delta < 0
                    ? "text-status-warning-fg"
                    : "text-text-primary",
            ].join(" ")}
          >
            {delta === null
              ? "—"
              : `${delta >= 0 ? "+" : ""}${delta.toFixed(cfg.decimals)}${cfg.unit}`}
          </div>
        </div>
        <div className="rounded-lg bg-bg-page px-3 py-2 col-span-2 sm:col-span-1">
          <div className="text-[11px] text-text-secondary">
            Average ({chartPoints.length} pass{chartPoints.length === 1 ? "" : "es"})
          </div>
          <div className="font-mono text-sm font-bold text-text-primary">
            {avgVal !== null ? `${avgVal.toFixed(cfg.decimals)}${cfg.unit}` : "—"}
          </div>
        </div>
      </div>

      {chartPoints.length === 0 ? (
        <div className="flex h-56 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-default bg-bg-page px-6 text-center">
          <p className="text-sm font-medium text-text-primary">
            No {cfg.shortLabel} observations recorded yet for {waterBodyName}
          </p>
          <p className="max-w-sm text-xs text-text-secondary">
            Run Sentinel-2 sync from the Satellite Explorer to populate optical
            pass history.
          </p>
        </div>
      ) : (
        <div className="h-60 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartPoints}
              margin={{ top: 10, right: 14, left: -10, bottom: 2 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-line)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--chart-line)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="var(--border-default)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                tickLine={false}
                axisLine={{ stroke: "var(--border-default)" }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                tickLine={false}
                axisLine={false}
                width={48}
                domain={["auto", "auto"]}
              />
              <Tooltip
                cursor={{
                  stroke: "var(--border-strong, var(--border-default))",
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const pt = payload[0]?.payload as (SatelliteTrendPoint & { value: number }) | undefined;
                  if (!pt) return null;
                  return (
                    <div className="rounded-md border border-border-default bg-bg-surface px-3 py-2 text-xs shadow-md">
                      <div className="font-medium text-text-primary">{pt.acquiredAt}</div>
                      <div className="mt-1 space-y-0.5 font-mono">
                        <div>
                          {cfg.shortLabel}:{" "}
                          <strong>
                            {pt.value.toFixed(cfg.decimals)}
                            {cfg.unit}
                          </strong>
                        </div>
                        <div className="text-text-secondary">
                          Cloud cover: {pt.cloudCoverPct}%
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--chart-line)"
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
                dot={{
                  r: 4,
                  fill: "var(--chart-line)",
                  stroke: "var(--bg-surface)",
                  strokeWidth: 1.5,
                }}
                activeDot={{
                  r: 6,
                  fill: "var(--chart-line)",
                  stroke: "var(--bg-surface)",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-xs text-text-secondary">{cfg.description}</p>
    </div>
  );
}

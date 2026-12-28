"use client";

import * as React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FilterChip } from "@/frontend/components/ui/Chips";
import { ChartPlotSkeleton } from "@/frontend/components/skeletons/DomainSkeletons";
import { RefetchOverlay } from "@/frontend/components/skeletons/SkeletonPrimitives";
import type { SeriesPoint } from "@/backend/services/waterBodies";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

type Parameter = "TDS" | "Turbidity" | "Temp.";
type Range = "24 h" | "7 d" | "30 d";

const PARAM_CONFIG: Record<
  Parameter,
  { key: "tds" | "turbidity" | "temperature"; unit: string; limit: number; limitLabelKey: "charts.limitLabelCpcb" | "charts.limitLabelWho" | "charts.limitLabelTemp" }
> = {
  TDS: { key: "tds", unit: "ppm", limit: 500, limitLabelKey: "charts.limitLabelCpcb" },
  Turbidity: { key: "turbidity", unit: "NTU", limit: 5.0, limitLabelKey: "charts.limitLabelWho" },
  "Temp.": { key: "temperature", unit: "°C", limit: 35, limitLabelKey: "charts.limitLabelTemp" },
};

/**
 * Interactive dual-lake overlay chart plotting two water bodies on shared axes
 * for direct comparison in `/analytics`.
 */
export function ComparisonChartCard({
  lakeA,
  lakeB,
  season,
}: {
  lakeA: WaterBody;
  lakeB: WaterBody;
  season?: "Monsoon" | "Winter" | "Summer";
}) {
  const { t, tEnum, intlLocale } = useI18n();
  const [param, setParam] = React.useState<Parameter>("TDS");
  const [range, setRange] = React.useState<Range>("7 d");
  const [seriesA, setSeriesA] = React.useState<SeriesPoint[]>([]);
  const [seriesB, setSeriesB] = React.useState<SeriesPoint[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    const seasonParam = season ? `&season=${encodeURIComponent(season)}` : "";
    Promise.all([
      fetch(
        `/api/water-bodies/${encodeURIComponent(lakeA.slug)}?range=${encodeURIComponent(range)}${seasonParam}`
      ).then((r) => (r.ok ? r.json() : { series: [] })),
      fetch(
        `/api/water-bodies/${encodeURIComponent(lakeB.slug)}?range=${encodeURIComponent(range)}${seasonParam}`
      ).then((r) => (r.ok ? r.json() : { series: [] })),
    ])
      .then(([resA, resB]) => {
        if (!active) return;
        setSeriesA((resA.series ?? []) as SeriesPoint[]);
        setSeriesB((resB.series ?? []) as SeriesPoint[]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [lakeA.slug, lakeB.slug, range, season]);

  const cfg = PARAM_CONFIG[param];
  const merged = React.useMemo(() => {
    const maxLen = Math.max(seriesA.length, seriesB.length);
    const rows = [];
    for (let i = 0; i < maxLen; i += 1) {
      const ptA = seriesA[i];
      const ptB = seriesB[i];
      const refIso = ptA?.recordedAt ?? ptB?.recordedAt ?? "";
      const date = new Date(refIso);
      const label = Number.isNaN(date.getTime())
        ? `#${i + 1}`
        : range === "24 h"
          ? new Intl.DateTimeFormat(intlLocale, { hour: "2-digit", minute: "2-digit", hour12: false, numberingSystem: "latn" }).format(date)
          : new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "short", numberingSystem: "latn" }).format(date);
      rows.push({
        label,
        a: ptA ? Number(ptA[cfg.key].toFixed(1)) : null,
        b: ptB ? Number(ptB[cfg.key].toFixed(1)) : null,
      });
    }
    return rows;
  }, [seriesA, seriesB, cfg.key, range, intlLocale]);

  const isInitialLoading = loading && seriesA.length === 0 && seriesB.length === 0;
  const isRefetching = loading && !isInitialLoading;

  return (
    <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-text-primary">
            {t("charts.overlayTitle", { lakeA: lakeA.name, lakeB: lakeB.name })}
          </h2>
          <p className="text-xs text-text-secondary">
            {isInitialLoading
              ? t("charts.loadingSeries")
              : t("charts.sharedAxes", { unit: cfg.unit })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["TDS", "Turbidity", "Temp."] as Parameter[]).map((p) => (
            <FilterChip key={p} active={param === p} onClick={() => setParam(p)}>
              {tEnum("parameter", p)}
            </FilterChip>
          ))}
        </div>
      </div>

      {isInitialLoading ? (
        <ChartPlotSkeleton heightClass="h-80" />
      ) : (
        <RefetchOverlay active={isRefetching} label={t("charts.updating")} className="h-80 w-full min-w-0">
          <div className="h-80 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={merged} margin={{ top: 14, right: 16, left: -8, bottom: 4 }}>
            <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
              axisLine={{ stroke: "var(--border-default)" }}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <ReferenceLine
              y={cfg.limit}
              stroke="var(--status-critical-fg)"
              strokeDasharray="5 4"
              strokeWidth={1.5}
              label={{ value: t(cfg.limitLabelKey), position: "insideTopRight", fill: "var(--status-critical-fg)", fontSize: 10 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-default)",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(value) => [`${value ?? "—"} ${cfg.unit}`, ""]}
            />
            <Legend
              wrapperStyle={{ fontSize: "12px", color: "var(--text-primary)" }}
              formatter={(value) => (
                <span className="text-text-primary">{value}</span>
              )}
            />
            <Line
              type="monotone"
              dataKey="a"
              name={lakeA.name}
              stroke="var(--brand-accent)"
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="b"
              name={lakeB.name}
              stroke="var(--chart-line)"
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
          </div>
        </RefetchOverlay>
      )}

      <div className="flex flex-wrap gap-2">
        {(["24 h", "7 d", "30 d"] as Range[]).map((r) => (
          <FilterChip key={r} active={range === r} onClick={() => setRange(r)}>
            {r}
          </FilterChip>
        ))}
      </div>
    </div>
  );
}

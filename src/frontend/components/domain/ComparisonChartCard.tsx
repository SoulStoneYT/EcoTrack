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
  const requestKey = `${lakeA.slug}|${lakeB.slug}|${range}|${season ?? ""}`;
  const [loadedKey, setLoadedKey] = React.useState("");
  const [fetchError, setFetchError] = React.useState(false);
  const loading = loadedKey !== requestKey;

  React.useEffect(() => {
    let active = true;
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
        setFetchError(false);
        setSeriesA((resA.series ?? []) as SeriesPoint[]);
        setSeriesB((resB.series ?? []) as SeriesPoint[]);
      })
      .catch(() => {
        if (!active) return;
        setFetchError(true);
        setSeriesA([]);
        setSeriesB([]);
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [lakeA.slug, lakeB.slug, range, season, requestKey]);

  const cfg = PARAM_CONFIG[param];
  const merged = React.useMemo(() => {
    // Group by timestamp bucket (1-minute resolution) and sort chronologically
    // so two lakes with different lengths/timestamps never jump backward in time.
    const byTime = new Map<
      number,
      { ts: number; a: number | null; b: number | null }
    >();

    for (const pt of seriesA) {
      const ts = Date.parse(pt.recordedAt);
      if (Number.isNaN(ts)) continue;
      const bucket = Math.floor(ts / 60_000) * 60_000;
      const existing = byTime.get(bucket) ?? { ts: bucket, a: null, b: null };
      existing.a = Number(pt[cfg.key].toFixed(1));
      byTime.set(bucket, existing);
    }

    for (const pt of seriesB) {
      const ts = Date.parse(pt.recordedAt);
      if (Number.isNaN(ts)) continue;
      const bucket = Math.floor(ts / 60_000) * 60_000;
      const existing = byTime.get(bucket) ?? { ts: bucket, a: null, b: null };
      existing.b = Number(pt[cfg.key].toFixed(1));
      byTime.set(bucket, existing);
    }

    const sorted = Array.from(byTime.values()).sort((x, y) => x.ts - y.ts);
    const timeFmt = new Intl.DateTimeFormat(intlLocale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      numberingSystem: "latn",
    });
    const dayFmt = new Intl.DateTimeFormat(intlLocale, {
      day: "numeric",
      month: "short",
      numberingSystem: "latn",
    });
    const fullFmt = new Intl.DateTimeFormat(intlLocale, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      numberingSystem: "latn",
    });

    return sorted.map((row) => {
      const date = new Date(row.ts);
      return {
        label: range === "24 h" ? timeFmt.format(date) : dayFmt.format(date),
        fullLabel: fullFmt.format(date),
        a: row.a,
        b: row.b,
      };
    });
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
      ) : merged.length === 0 ? (
        <div className="flex h-80 w-full items-center justify-center rounded-md border border-dashed border-border-default bg-bg-page px-4 text-center text-sm text-text-secondary">
          {fetchError
            ? "Could not load comparison readings right now. Try switching the time range."
            : `No readings available for ${lakeA.name} or ${lakeB.name} in the selected ${range} window.`}
        </div>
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
              labelFormatter={(_label, payload) => {
                const full = payload?.[0]?.payload?.fullLabel as string | undefined;
                return full ?? String(_label ?? "");
              }}
              formatter={(value, name) => [`${value ?? "—"} ${cfg.unit}`, name]}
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

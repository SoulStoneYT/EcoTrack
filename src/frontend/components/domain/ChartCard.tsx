"use client";

import * as React from "react";
import { Download, X } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FilterChip } from "@/frontend/components/ui/Chips";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";
import { ChartPlotSkeleton } from "@/frontend/components/skeletons/DomainSkeletons";
import { RefetchOverlay } from "@/frontend/components/skeletons/SkeletonPrimitives";
import { createClient } from "@/backend/supabase/client";
import type { SeriesPoint } from "@/backend/services/waterBodies";
import { useI18n } from "@/i18n";

type Parameter = "TDS" | "Turbidity" | "Temp.";
type Range = "Live" | "24 h" | "7 d" | "30 d" | "6 mo" | "Custom";

const PARAM_META: Record<
  Parameter,
  {
    key: "tds" | "turbidity" | "temperature";
    unit: string;
    limit: number;
    limitLabelKey: "charts.limitLabelCpcb" | "charts.limitLabelWho" | "charts.limitLabelTemp";
    standard: string;
  }
> = {
  TDS: {
    key: "tds",
    unit: "ppm",
    limit: 500,
    limitLabelKey: "charts.limitLabelCpcb",
    standard: "CPCB Class C",
  },
  Turbidity: {
    key: "turbidity",
    unit: "NTU",
    limit: 5.0,
    limitLabelKey: "charts.limitLabelWho",
    standard: "WHO",
  },
  "Temp.": {
    key: "temperature",
    unit: "°C",
    limit: 35,
    limitLabelKey: "charts.limitLabelTemp",
    standard: "Surface Guideline",
  },
};

interface ChartRow extends SeriesPoint {
  timeLabel: string;
  fullTime: string;
  value: number;
  delta: number | null;
  pointStatus: "good" | "warning" | "critical";
}

function formatTickLabel(iso: string, range: Range, intlLocale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  if (range === "Live") {
    return new Intl.DateTimeFormat(intlLocale, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      numberingSystem: "latn",
    }).format(date);
  }
  if (range === "24 h") {
    return new Intl.DateTimeFormat(intlLocale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      numberingSystem: "latn",
    }).format(date);
  }
  return new Intl.DateTimeFormat(intlLocale, {
    day: "numeric",
    month: "short",
    numberingSystem: "latn",
  }).format(date);
}

function formatFullTime(iso: string, intlLocale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(intlLocale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    numberingSystem: "latn",
  }).format(date);
}

function getDotColor(status: "good" | "warning" | "critical"): string {
  if (status === "critical") return "var(--status-critical-fg)";
  if (status === "warning") return "var(--status-warning-fg)";
  return "var(--chart-line)";
}

export function ChartCard({
  title,
  waterBodySlug,
}: {
  title?: string;
  /** When provided, fetches live time-bucketed sensor readings from `/api/water-bodies/[slug]`. */
  waterBodySlug?: string;
}) {
  const { t, tEnum, intlLocale } = useI18n();
  const [param, setParam] = React.useState<Parameter>("TDS");
  const [range, setRange] = React.useState<Range>("7 d");
  const [customFrom, setCustomFrom] = React.useState("");
  const [customTo, setCustomTo] = React.useState("");
  const [liveSeries, setLiveSeries] = React.useState<SeriesPoint[] | null>(null);
  const fetchKey = waterBodySlug
    ? `${waterBodySlug}|${range}|${customFrom}|${customTo}`
    : "";
  const [loadedKey, setLoadedKey] = React.useState(waterBodySlug ? "" : fetchKey);
  const [hasLoadedOnce, setHasLoadedOnce] = React.useState(!waterBodySlug);
  const [pinnedPoint, setPinnedPoint] = React.useState<ChartRow | null>(null);
  const liveBufferRef = React.useRef<SeriesPoint[]>([]);

  const gradientId = React.useId().replace(/:/g, "");
  const meta = PARAM_META[param];

  const [liveConnectedRaw, setLiveConnectedRaw] = React.useState(false);
  const liveConnected = Boolean(waterBodySlug) && range === "Live" && liveConnectedRaw;

  const loading =
    Boolean(waterBodySlug) &&
    !(range === "Custom" && !customFrom && !customTo) &&
    loadedKey !== fetchKey;

  // Fetch historical series (or pre-seed last 24h when switching into Live mode)
  React.useEffect(() => {
    if (!waterBodySlug) return;
    if (range === "Custom" && !customFrom && !customTo) return;

    let active = true;
    const queryRange = range === "Live" ? "24 h" : range;
    const params = new URLSearchParams({ range: queryRange });
    if (range === "Custom" && customFrom) params.set("from", customFrom);
    if (range === "Custom" && customTo) params.set("to", customTo);

    fetch(`/api/water-bodies/${encodeURIComponent(waterBodySlug)}?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { series?: SeriesPoint[] } | null) => {
        if (!active || !Array.isArray(data?.series)) return;
        if (range === "Live") {
          const seed = data.series.slice(-15);
          const mergedMap = new Map<string, SeriesPoint>();
          for (const pt of seed) mergedMap.set(pt.recordedAt, pt);
          for (const pt of liveBufferRef.current) mergedMap.set(pt.recordedAt, pt);
          const merged = Array.from(mergedMap.values())
            .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt))
            .slice(-60);
          setLiveSeries(merged);
        } else {
          setLiveSeries(data.series);
        }
        setPinnedPoint(null);
      })
      .catch(() => {
        if (active && range !== "Live") setLiveSeries(null);
      })
      .finally(() => {
        if (active) {
          setLoadedKey(fetchKey);
          setHasLoadedOnce(true);
        }
      });

    return () => {
      active = false;
    };
  }, [waterBodySlug, range, customFrom, customTo, fetchKey]);

  // Subscribe to Supabase Realtime Broadcast when Live (1s) mode is active
  React.useEffect(() => {
    if (!waterBodySlug || range !== "Live") {
      liveBufferRef.current = [];
      return;
    }

    liveBufferRef.current = [];
    const supabase = createClient();
    const channel = supabase
      .channel(`live-telemetry:${waterBodySlug}`)
      .on(
        "broadcast",
        { event: "reading" },
        (msg: {
          payload?: {
            recordedAt?: string;
            tds?: number;
            turbidity?: number;
            temperature?: number;
          };
        }) => {
          const p = msg.payload;
          if (!p || typeof p.tds !== "number") return;
          const nextPt: SeriesPoint = {
            recordedAt: p.recordedAt ?? new Date().toISOString(),
            tds: Number(p.tds),
            turbidity: Number(p.turbidity ?? 0),
            temperature: Number(p.temperature ?? 0),
          };
          liveBufferRef.current = [...liveBufferRef.current, nextPt].slice(-60);
          setLiveSeries((prev) => [...(prev ?? []), nextPt].slice(-60));
        }
      )
      .subscribe((status) => {
        setLiveConnectedRaw(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [waterBodySlug, range]);

  const isInitialLoading = Boolean(waterBodySlug) && loading && !hasLoadedOnce;
  const isRefetching = Boolean(waterBodySlug) && loading && hasLoadedOnce;

  const rawPoints = React.useMemo<SeriesPoint[]>(
    () => (liveSeries && liveSeries.length > 0 ? liveSeries : []),
    [liveSeries]
  );
  const isLive = rawPoints.length > 0;

  const chartData: ChartRow[] = React.useMemo(() => {
    return rawPoints.map((pt, idx) => {
      const val = pt[meta.key];
      const prev = idx > 0 ? rawPoints[idx - 1][meta.key] : null;
      const pointStatus: "good" | "warning" | "critical" =
        val > meta.limit
          ? "critical"
          : val >= meta.limit * 0.85
            ? "warning"
            : "good";
      return {
        ...pt,
        timeLabel: formatTickLabel(pt.recordedAt, range, intlLocale),
        fullTime: formatFullTime(pt.recordedAt, intlLocale),
        value: Number(val.toFixed(param === "TDS" ? 0 : 1)),
        delta:
          prev !== null
            ? Number((val - prev).toFixed(param === "TDS" ? 0 : 1))
            : null,
        pointStatus,
      };
    });
  }, [rawPoints, meta.key, meta.limit, param, range, intlLocale]);

  const values = chartData.map((d) => d.value);
  const hasValues = values.length > 0;
  const minVal = hasValues ? Math.min(...values) : 0;
  const maxVal = hasValues ? Math.max(...values) : 0;
  const avgVal = hasValues ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const latestVal = hasValues ? values[values.length - 1] : 0;
  const breachCount = chartData.filter((d) => d.pointStatus === "critical").length;

  const yDomainMax = Math.ceil(Math.max(maxVal, meta.limit) * 1.12);
  const yDomainMin = Math.floor(Math.max(0, minVal * 0.88));

  const handleExportCsv = () => {
    if (!hasValues) return;
    const csv = [
      "Timestamp,TDS_ppm,Turbidity_NTU,Temperature_C",
      ...rawPoints.map(
        (pt) => `${pt.recordedAt},${pt.tds},${pt.turbidity},${pt.temperature}`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${waterBodySlug ?? "ecotrack"}-${param.replace(/\./g, "").toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-lg border border-border-default bg-bg-surface p-5 md:p-6 space-y-4">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          {title && (
            <h3 className="font-display text-lg font-semibold text-text-primary">
              {title}
            </h3>
          )}
          {waterBodySlug && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-text-secondary">
              {range === "Live" ? (
                <>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      liveConnected
                        ? "animate-pulse bg-status-good-fg"
                        : "bg-status-warning-fg"
                    }`}
                    aria-hidden
                  />
                  <span>
                    {liveConnected
                      ? `LIVE (1s) · ${chartData.length} pts`
                      : "Connecting stream..."}
                  </span>
                </>
              ) : loading ? (
                t("common.loading")
              ) : isLive ? (
                t("charts.livePoints", { count: chartData.length })
              ) : (
                "No probe readings"
              )}
            </span>
          )}
          {breachCount > 0 && (
            <StatusBadge
              status="critical"
              label={
                breachCount === 1
                  ? t("charts.breachSingular", { count: breachCount })
                  : t("charts.breachPlural", { count: breachCount })
              }
            />
          )}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={!hasValues}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-default px-3 py-1.5 text-xs font-medium text-text-secondary hover:border-text-primary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed md:min-h-0 md:px-2.5"
        >
          <Download className="h-3.5 w-3.5" aria-hidden />
          <span>{t("common.csv")}</span>
        </button>
      </div>

      {/* Parameter chips */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("charts.parameterAria")}>
          {(["TDS", "Turbidity", "Temp."] as Parameter[]).map((p) => (
            <FilterChip
              key={p}
              active={param === p}
              onClick={() => {
                setParam(p);
                setPinnedPoint(null);
              }}
            >
              {tEnum("parameter", p)}
            </FilterChip>
          ))}
        </div>
        <span className="font-mono text-[11px] text-text-secondary">
          {t("charts.limitHint", {
            standard: meta.standard,
            limit: meta.limit,
            unit: meta.unit,
          })}
        </span>
      </div>

      {/* Interactive Recharts AreaChart */}
      {isInitialLoading ? (
        <ChartPlotSkeleton heightClass="h-64" />
      ) : !hasValues ? (
        <div className="flex h-64 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-default bg-bg-page px-6 text-center">
          {range === "Live" ? (
            <>
              <div className="inline-flex items-center gap-2 text-sm font-medium text-text-primary">
                <span
                  className={`h-2 w-2 rounded-full ${
                    liveConnected
                      ? "animate-pulse bg-status-good-fg"
                      : "bg-status-warning-fg"
                  }`}
                  aria-hidden
                />
                <span>
                  {liveConnected
                    ? "Stream connected — waiting for 1s telemetry packets"
                    : "Connecting to live telemetry stream..."}
                </span>
              </div>
              <p className="max-w-md text-xs text-text-secondary">
                Start the pulse in{" "}
                <strong className="text-text-primary">Admin → Ingestion</strong>{" "}
                or run{" "}
                <code className="rounded bg-bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-text-primary">
                  node scripts/simulate-esp32.mjs --live
                  {waterBodySlug ? ` --node=${waterBodySlug === "live-demo-station" ? "esp32-demo-01" : "esp32-powai-n02"}` : ""}
                </code>
                .
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-text-primary">
                No in-water sensor readings for this period
              </p>
              <p className="max-w-sm text-xs text-text-secondary">
                Try a wider time range, or inspect Sentinel-2 optical observations
                if this water body is satellite-only.
              </p>
            </>
          )}
        </div>
      ) : (
        <RefetchOverlay active={isRefetching} label={t("charts.updatingChart")} className="h-64 w-full min-w-0">
          <div className="h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 12, left: -12, bottom: 4 }}
            onClick={(state) => {
              const payload = (
                state as { activePayload?: { payload: ChartRow }[] } | null
              )?.activePayload?.[0]?.payload;
              if (payload) {
                setPinnedPoint(payload);
              }
            }}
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
              dataKey="timeLabel"
              tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
              axisLine={{ stroke: "var(--border-default)" }}
              tickLine={false}
              minTickGap={24}
            />

            <YAxis
              domain={[yDomainMin, yDomainMax]}
              tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={52}
            />

            <ReferenceLine
              y={meta.limit}
              stroke="var(--status-critical-fg)"
              strokeDasharray="5 4"
              strokeWidth={1.5}
              label={{
                value: t(meta.limitLabelKey),
                position: "insideTopRight",
                fill: "var(--status-critical-fg)",
                fontSize: 10,
                fontWeight: 600,
              }}
            />

            <Tooltip
              cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const row = payload[0].payload as ChartRow;
                return (
                  <div className="rounded-lg border border-border-default bg-bg-surface p-3 shadow-lg text-xs space-y-1">
                    <div className="font-medium text-text-secondary">
                      {row.fullTime}
                    </div>
                    <div className="flex items-center gap-2 font-mono text-sm font-bold text-text-primary">
                      <span>
                        {row.value} {meta.unit}
                      </span>
                      {row.delta !== null && row.delta !== 0 && (
                        <span
                          className={
                            row.delta > 0
                              ? "text-[11px] font-medium text-status-warning-fg"
                              : "text-[11px] font-medium text-status-good-fg"
                          }
                        >
                          {row.delta > 0 ? `+${row.delta}` : row.delta}
                        </span>
                      )}
                    </div>
                    <div
                      className={
                        row.pointStatus === "critical"
                          ? "font-medium text-status-critical-fg"
                          : row.pointStatus === "warning"
                            ? "font-medium text-status-warning-fg"
                            : "font-medium text-status-good-fg"
                      }
                    >
                      {row.pointStatus === "critical"
                        ? t("charts.aboveLimit", { standard: meta.standard })
                        : row.pointStatus === "warning"
                          ? t("charts.approaching")
                          : t("charts.withinSafe")}
                    </div>
                    <div className="text-[10px] text-text-secondary">
                      {t("charts.clickToPin")}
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
              activeDot={{ r: 6, stroke: "var(--bg-surface)", strokeWidth: 2 }}
              dot={(dotProps) => {
                const { cx, cy, payload, index } = dotProps as {
                  cx?: number;
                  cy?: number;
                  payload?: ChartRow;
                  index?: number;
                };
                if (cx === undefined || cy === undefined || !payload) {
                  return <g key={`empty-${index}`} />;
                }
                const isPinned = pinnedPoint?.recordedAt === payload.recordedAt;
                const fill = getDotColor(payload.pointStatus);
                return (
                  <circle
                    key={`dot-${payload.recordedAt}-${index}`}
                    cx={cx}
                    cy={cy}
                    r={isPinned ? 6 : payload.pointStatus === "critical" ? 4.5 : 3}
                    fill={fill}
                    stroke="var(--bg-surface)"
                    strokeWidth={isPinned ? 2.5 : 1.5}
                    className="cursor-pointer"
                  />
                );
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
          </div>
        </RefetchOverlay>
      )}

      {/* Pinned point inspector (shows all 3 metrics when a point is clicked) */}
      {pinnedPoint && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-text-primary/20 bg-bg-subtle p-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-text-primary">
              {t("charts.pinned", { time: pinnedPoint.fullTime })}
            </span>
            <span className="font-mono text-text-primary">
              TDS: <strong>{Math.round(pinnedPoint.tds)} ppm</strong>
            </span>
            <span className="font-mono text-text-primary">
              {tEnum("parameter", "Turbidity")}: <strong>{pinnedPoint.turbidity.toFixed(1)} NTU</strong>
            </span>
            <span className="font-mono text-text-primary">
              {tEnum("parameter", "Temp.")}: <strong>{pinnedPoint.temperature.toFixed(1)} °C</strong>
            </span>
            <StatusBadge
              status={pinnedPoint.pointStatus}
              label={
                pinnedPoint.pointStatus === "critical"
                  ? tEnum("compliance", "Breached")
                  : pinnedPoint.pointStatus === "warning"
                    ? tEnum("compliance", "nearLimit")
                    : tEnum("compliance", "Compliant")
              }
            />
          </div>
          <button
            type="button"
            onClick={() => setPinnedPoint(null)}
            aria-label={t("charts.clearPinned")}
            className="rounded p-1 text-text-secondary hover:bg-bg-surface hover:text-text-primary cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      )}

      {/* Summary statistics strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: t("charts.min"), value: hasValues ? `${minVal} ${meta.unit}` : "—" },
          {
            label: t("charts.average"),
            value: hasValues
              ? `${avgVal.toFixed(param === "TDS" ? 0 : 1)} ${meta.unit}`
              : "—",
          },
          { label: t("charts.max"), value: hasValues ? `${maxVal} ${meta.unit}` : "—" },
          { label: t("charts.latest"), value: hasValues ? `${latestVal} ${meta.unit}` : "—" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg bg-bg-page px-3 py-2">
            <div className="text-[11px] text-text-secondary">{stat.label}</div>
            <div className="font-mono text-sm font-bold text-text-primary">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Range selector + working Custom date range */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("charts.timeRangeAria")}>
          {(["Live", "24 h", "7 d", "30 d", "6 mo", "Custom"] as Range[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRange(r);
                setPinnedPoint(null);
              }}
              aria-pressed={range === r}
              className={[
                "inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded px-2.5 text-xs font-medium cursor-pointer transition-colors md:min-h-[32px] md:min-w-0",
                range === r
                  ? r === "Live"
                    ? "bg-status-good-bg text-status-good-fg font-semibold"
                    : "bg-bg-subtle text-text-link font-semibold"
                  : "text-text-secondary hover:bg-bg-subtle/60 hover:text-text-primary",
              ].join(" ")}
            >
              {r === "Live" && (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    range === "Live" ? "animate-pulse bg-status-good-fg" : "bg-text-secondary"
                  }`}
                  aria-hidden
                />
              )}
              <span>{r === "Custom" ? t("charts.custom") : r === "Live" ? "Live (1s)" : r}</span>
            </button>
          ))}
        </div>

        {range === "Custom" && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1 text-text-secondary">
              {t("charts.from")}
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded border border-border-default bg-bg-surface px-2 py-1 font-mono text-xs text-text-primary"
              />
            </label>
            <label className="flex items-center gap-1 text-text-secondary">
              {t("charts.to")}
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded border border-border-default bg-bg-surface px-2 py-1 font-mono text-xs text-text-primary"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

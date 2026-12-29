"use client";

import * as React from "react";
import { Download, X } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AppShell,
  Button,
  ChartPlotSkeleton,
  DataTable,
  DataTableSkeleton,
  FilterChip,
  RefetchOverlay,
  StatCardSkeleton,
  StatusBadge,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import type {
  PageVisitStat,
  SiteAnalyticsSummary,
  TrafficPoint,
} from "@/backend/services/analytics";

type Range = "24 h" | "7 d" | "30 d" | "90 d";
type SeriesMode = "views" | "visitors";

export default function AdminUserAnalyticsPage() {
  const [summary, setSummary] = React.useState<SiteAnalyticsSummary | null>(null);
  const [range, setRange] = React.useState<Range>("30 d");
  const [loadedRange, setLoadedRange] = React.useState<Range | null>(null);
  const [seriesMode, setSeriesMode] = React.useState<SeriesMode>("views");
  const [pinnedPoint, setPinnedPoint] = React.useState<TrafficPoint | null>(null);
  const loading = loadedRange !== range;

  const gradientId = React.useId().replace(/:/g, "");

  React.useEffect(() => {
    let active = true;

    fetch(`/api/analytics/summary?range=${encodeURIComponent(range)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load analytics");
        return res.json();
      })
      .then((data: SiteAnalyticsSummary) => {
        if (active) setSummary(data);
      })
      .catch(() => {
        if (active) setSummary(null);
      })
      .finally(() => {
        if (active) setLoadedRange(range);
      });

    return () => {
      active = false;
    };
  }, [range]);

  const series = React.useMemo<TrafficPoint[]>(
    () => summary?.trafficSeries ?? [],
    [summary]
  );

  const stats = React.useMemo(() => {
    if (series.length === 0) {
      return { peak: 0, avg: 0, total: 0 };
    }
    const values = series.map((p) => p[seriesMode]);
    const total = values.reduce((sum, v) => sum + v, 0);
    const peak = Math.max(...values);
    const avg = Math.round(total / values.length);
    return { peak, avg, total };
  }, [series, seriesMode]);

  const handleExportCsv = () => {
    if (!summary) return;
    const csvCell = (val: string | number) => {
      const s = String(val);
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const csv = [
      "Route,Label,Views,UniqueVisitors,AvgTime,TopAction,Trend",
      ...summary.topPages.map((p) =>
        [
          csvCell(p.route),
          csvCell(p.label),
          p.views,
          p.uniqueVisitors,
          csvCell(p.avgTime),
          csvCell(p.topAction),
          csvCell(p.trendPct),
        ].join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecotrack-user-analytics-${range.replace(/\s+/g, "")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleChartClick = (state: unknown) => {
    if (!state || typeof state !== "object") return;
    const maybeState = state as { activePayload?: Array<{ payload?: TrafficPoint }> };
    const clicked = maybeState.activePayload?.[0]?.payload;
    if (!clicked) return;
    setPinnedPoint((prev) => (prev?.iso === clicked.iso ? null : clicked));
  };

  const modeLabel = seriesMode === "views" ? "Page Views" : "Unique Visitors";

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              User &amp; Website Analytics
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Privacy-first website visits, top water bodies, device splits, and
              citizen engagement (no tracking cookies or PII).
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={handleExportCsv}
            disabled={!summary || summary.topPages.length === 0}
          >
            <Download className="h-4 w-4" aria-hidden />
            <span>Export CSV</span>
          </Button>
        </div>

        {/* Top KPIs */}
        {loading && !summary ? (
          <section
            aria-label="Loading website traffic key metrics"
            className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6"
          >
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </section>
        ) : (
        <section
          aria-label="Website traffic key metrics"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6"
        >
          <div className="rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="font-mono text-3xl font-bold text-text-primary">
              {summary ? summary.totalVisits30d.toLocaleString() : "—"}
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-text-secondary">
              <span>Total Website Visits ({range})</span>
              <span className="font-mono font-medium text-text-link">
                {summary?.visitsDeltaPct ?? "—"}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="font-mono text-3xl font-bold text-text-primary">
              {summary ? summary.uniqueVisitors.toLocaleString() : "—"}
            </div>
            <div className="mt-1 text-xs text-text-secondary">
              Estimated Unique Visitors ({range})
            </div>
          </div>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="font-mono text-3xl font-bold text-text-primary">
              {summary?.avgSessionDuration ?? "—"}
            </div>
            <div className="mt-1 text-xs text-text-secondary">
              Avg. Session Duration
            </div>
          </div>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="font-mono text-3xl font-bold text-text-primary">
              {summary ? summary.citizenActions.toLocaleString() : "—"}
            </div>
            <div className="mt-1 text-xs text-text-secondary">
              Citizen Actions (Follows / Reports)
            </div>
          </div>
        </section>
        )}

        {/* Traffic Trend + Device / Funnel */}
        <section className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="min-w-0 space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <FilterChip
                  active={seriesMode === "views"}
                  onClick={() => setSeriesMode("views")}
                >
                  Page Views
                </FilterChip>
                <FilterChip
                  active={seriesMode === "visitors"}
                  onClick={() => setSeriesMode("visitors")}
                >
                  Unique Visitors
                </FilterChip>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["24 h", "7 d", "30 d", "90 d"] as Range[]).map((r) => (
                  <FilterChip
                    key={r}
                    active={range === r}
                    onClick={() => {
                      setPinnedPoint(null);
                      setRange(r);
                    }}
                  >
                    {r}
                  </FilterChip>
                ))}
              </div>
            </div>

            {/* Summary Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-border-default bg-bg-page px-3 py-1 text-text-secondary">
                Peak{" "}
                <strong className="font-mono text-text-primary">
                  {loading ? "—" : stats.peak.toLocaleString()}
                </strong>
              </span>
              <span className="rounded-full border border-border-default bg-bg-page px-3 py-1 text-text-secondary">
                Avg{" "}
                <strong className="font-mono text-text-primary">
                  {loading ? "—" : stats.avg.toLocaleString()}
                </strong>
              </span>
              <span className="rounded-full border border-border-default bg-bg-page px-3 py-1 text-text-secondary">
                Total{" "}
                <strong className="font-mono text-text-primary">
                  {loading ? "—" : stats.total.toLocaleString()}
                </strong>
              </span>
              <span className="ml-auto text-text-secondary">
                Click a point to pin details
              </span>
            </div>

            {/* Interactive Recharts AreaChart */}
            {loading && series.length === 0 ? (
              <ChartPlotSkeleton heightClass="h-56" />
            ) : series.length === 0 ? (
              <div className="flex h-56 w-full items-center justify-center rounded-md border border-dashed border-border-default text-sm text-text-secondary">
                No tracked visits yet for {range}.
              </div>
            ) : (
              <RefetchOverlay active={loading} label="Updating...">
                <div
                  className="h-56 w-full"
                  role="img"
                  aria-label={`Website ${modeLabel} trend over ${range}`}
                >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={series}
                    margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                    onClick={handleChartClick}
                  >
                    <defs>
                      <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor="var(--chart-line)"
                          stopOpacity={0.28}
                        />
                        <stop
                          offset="95%"
                          stopColor="var(--chart-line)"
                          stopOpacity={0.02}
                        />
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
                      minTickGap={18}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                    />
                    <Tooltip
                      cursor={{
                        stroke: "var(--border-strong, var(--border-default))",
                        strokeWidth: 1,
                        strokeDasharray: "4 4",
                      }}
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const point = payload[0]?.payload as TrafficPoint | undefined;
                        if (!point) return null;
                        return (
                          <div className="rounded-md border border-border-default bg-bg-surface px-3 py-2 text-xs shadow-md">
                            <div className="font-medium text-text-primary">
                              {point.label}
                            </div>
                            <div className="mt-1 space-y-0.5 font-mono">
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-text-secondary">Page Views</span>
                                <span className="font-semibold text-text-primary">
                                  {point.views.toLocaleString()}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-text-secondary">Est. Visitors</span>
                                <span className="font-semibold text-text-primary">
                                  {point.visitors.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey={seriesMode}
                      name={modeLabel}
                      stroke="var(--chart-line)"
                      strokeWidth={2.5}
                      fill={`url(#${gradientId})`}
                      dot={(props) => {
                        const { cx, cy, payload } = props as {
                          cx?: number;
                          cy?: number;
                          payload?: TrafficPoint;
                        };
                        if (cx == null || cy == null || !payload) return <g key={payload?.iso} />;
                        const isPinned = pinnedPoint?.iso === payload.iso;
                        return (
                          <circle
                            key={payload.iso}
                            cx={cx}
                            cy={cy}
                            r={isPinned ? 6 : 3.5}
                            fill={isPinned ? "var(--text-primary)" : "var(--chart-line)"}
                            stroke="var(--bg-surface)"
                            strokeWidth={isPinned ? 2 : 1.5}
                            className="cursor-pointer"
                            onClick={() =>
                              setPinnedPoint((prev) =>
                                prev?.iso === payload.iso ? null : payload
                              )
                            }
                          />
                        );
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
              </RefetchOverlay>
            )}

            {/* Pinned Bucket Inspector */}
            {pinnedPoint && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-default bg-bg-page px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <span className="text-text-secondary">Pinned </span>
                    <strong className="text-text-primary">{pinnedPoint.label}</strong>
                  </div>
                  <div className="font-mono">
                    <span className="text-text-secondary">Views: </span>
                    <strong className="text-text-primary">
                      {pinnedPoint.views.toLocaleString()}
                    </strong>
                  </div>
                  <div className="font-mono">
                    <span className="text-text-secondary">Est. Visitors: </span>
                    <strong className="text-text-primary">
                      {pinnedPoint.visitors.toLocaleString()}
                    </strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPinnedPoint(null)}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-text-secondary hover:bg-bg-surface hover:text-text-primary"
                  aria-label="Clear pinned bucket"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                  <span>Clear</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <span>
                Live tracked views ({range}):{" "}
                <strong className="font-mono text-text-primary">
                  {summary ? summary.liveTrackedViews.toLocaleString() : "—"}
                </strong>
              </span>
              <span>Source: Supabase page_views (no tracking cookies or PII)</span>
            </div>
          </div>

          <aside className="min-w-0 space-y-5 rounded-lg border border-border-default bg-bg-surface p-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Device &amp; Theme Split
              </h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Mobile (390px)</span>
                  <span className="font-mono font-medium">
                    {summary ? `${summary.deviceSplit.mobilePct}%` : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Desktop (1440px)</span>
                  <span className="font-mono font-medium">
                    {summary ? `${summary.deviceSplit.desktopPct}%` : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Tablet (768px)</span>
                  <span className="font-mono font-medium">
                    {summary ? `${summary.deviceSplit.tabletPct}%` : "—"}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border-default pt-2">
                  <span className="text-text-secondary">Light / Dark Theme</span>
                  <span className="font-mono font-medium">
                    {summary
                      ? `${summary.themeSplit.lightPct}% / ${summary.themeSplit.darkPct}%`
                      : "—"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-border-default pt-4">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Citizen Funnel
              </h2>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Total Visits</span>
                  <span className="font-mono">
                    {summary ? summary.funnel.visits.toLocaleString() : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Lake Detail Views</span>
                  <span className="font-mono">
                    {summary
                      ? summary.funnel.lakeDetailViews.toLocaleString()
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Alert Subscriptions</span>
                  <span className="font-mono text-text-link">
                    {summary
                      ? summary.funnel.followsSubscribed.toLocaleString()
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Community Reports</span>
                  <span className="font-mono text-text-link">
                    {summary
                      ? summary.funnel.communityReports.toLocaleString()
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </section>

        {/* Top Pages & Water Bodies */}
        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            Top Routes &amp; Monitored Water Bodies
          </h2>
          {loading && !summary ? (
            <DataTableSkeleton
              columns={5}
              rows={6}
              label="Loading top website routes"
            />
          ) : (
            <RefetchOverlay active={loading} label="Updating...">
              <DataTable<PageVisitStat>
            caption="Top website routes and water bodies"
            rows={summary?.topPages ?? []}
            rowKey={(r) => r.route}
            columns={[
              {
                key: "route",
                header: "Route / Water Body",
                render: (r) => (
                  <div>
                    <div className="font-medium text-text-primary">
                      {r.label}
                    </div>
                    <div className="font-mono text-xs text-text-secondary">
                      {r.route}
                    </div>
                  </div>
                ),
              },
              {
                key: "views",
                header: "Page Views",
                render: (r) => (
                  <span className="font-mono text-sm">
                    {r.views.toLocaleString()}
                  </span>
                ),
              },
              {
                key: "visitors",
                header: "Unique Visitors",
                render: (r) => (
                  <span className="font-mono text-sm text-text-secondary">
                    {r.uniqueVisitors.toLocaleString()}
                  </span>
                ),
              },
              {
                key: "trend",
                header: "Trend",
                render: (r) => (
                  <StatusBadge status="good" label={r.trendPct} />
                ),
              },
              {
                key: "action",
                header: "Top Action",
                render: (r) => (
                  <span className="text-xs font-medium text-text-secondary">
                    {r.topAction}
                  </span>
                ),
              },
            ]}
          />
            </RefetchOverlay>
          )}
        </section>
      </div>
    </AppShell>
  );
}

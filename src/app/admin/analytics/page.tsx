"use client";

import * as React from "react";
import { Download } from "lucide-react";
import {
  AppShell,
  Button,
  DataTable,
  FilterChip,
  StatusBadge,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import type {
  PageVisitStat,
  SiteAnalyticsSummary,
} from "@/backend/services/analytics";

type Range = "24 h" | "7 d" | "30 d" | "90 d";
type SeriesMode = "views" | "visitors";

const TRAFFIC_SERIES: Record<Range, { views: number[]; visitors: number[] }> = {
  "24 h": {
    views: [210, 260, 240, 310, 380, 420, 390, 460],
    visitors: [110, 130, 125, 160, 195, 220, 200, 240],
  },
  "7 d": {
    views: [1420, 1680, 1590, 1920, 2140, 2380, 2290, 2610],
    visitors: [590, 680, 640, 790, 860, 940, 910, 1020],
  },
  "30 d": {
    views: [3100, 3600, 3450, 4120, 4600, 4950, 5210, 5680],
    visitors: [1250, 1420, 1380, 1690, 1840, 1980, 2100, 2310],
  },
  "90 d": {
    views: [8200, 9400, 10100, 11800, 13200, 14900, 16500, 18420],
    visitors: [3100, 3600, 3900, 4500, 5100, 5800, 6300, 6890],
  },
};

function buildPath(values: number[]) {
  const min = Math.min(...values) * 0.9;
  const max = Math.max(...values) * 1.05;
  return values
    .map((v, i) => {
      const x = 16 + i * 54;
      const norm = (v - min) / (max - min || 1);
      const y = 115 - norm * 90;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export default function AdminUserAnalyticsPage() {
  const [summary, setSummary] = React.useState<SiteAnalyticsSummary | null>(null);
  const [range, setRange] = React.useState<Range>("30 d");
  const [seriesMode, setSeriesMode] = React.useState<SeriesMode>("views");

  React.useEffect(() => {
    fetch("/api/analytics/summary")
      .then((res) => res.json())
      .then((data: SiteAnalyticsSummary) => setSummary(data))
      .catch(() => {});
  }, []);

  const handleExportCsv = () => {
    if (!summary) return;
    const csv = [
      "Route,Label,Views,UniqueVisitors,AvgTime,TopAction,Trend",
      ...summary.topPages.map(
        (p) =>
          `"${p.route}","${p.label}",${p.views},${p.uniqueVisitors},"${p.avgTime}","${p.topAction}","${p.trendPct}"`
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

  const activeValues = TRAFFIC_SERIES[range][seriesMode];
  const linePath = buildPath(activeValues);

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
              citizen engagement (zero cookies or PII).
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={handleExportCsv}
            disabled={!summary}
          >
            <Download className="h-4 w-4" aria-hidden />
            <span>Export CSV</span>
          </Button>
        </div>

        {/* Top KPIs */}
        <section
          aria-label="Website traffic key metrics"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6"
        >
          <div className="rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="font-mono text-3xl font-bold text-text-primary">
              {summary ? summary.totalVisits30d.toLocaleString() : "18,420"}
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-text-secondary">
              <span>Total Website Visits (30d)</span>
              <span className="font-mono font-medium text-text-link">
                {summary?.visitsDeltaPct ?? "+14.2%"}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="font-mono text-3xl font-bold text-text-primary">
              {summary ? summary.uniqueVisitors.toLocaleString() : "6,890"}
            </div>
            <div className="mt-1 text-xs text-text-secondary">
              Unique Visitors
            </div>
          </div>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="font-mono text-3xl font-bold text-text-primary">
              {summary?.avgSessionDuration ?? "3m 42s"}
            </div>
            <div className="mt-1 text-xs text-text-secondary">
              Avg. Session Duration
            </div>
          </div>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="font-mono text-3xl font-bold text-text-primary">
              {summary ? summary.citizenActions.toLocaleString() : "1,240"}
            </div>
            <div className="mt-1 text-xs text-text-secondary">
              Citizen Actions (Follows / Reports)
            </div>
          </div>
        </section>

        {/* Traffic Trend + Device / Funnel */}
        <section className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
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
                    onClick={() => setRange(r)}
                  >
                    {r}
                  </FilterChip>
                ))}
              </div>
            </div>

            <svg
              viewBox="0 0 420 135"
              className="h-44 w-full"
              role="img"
              aria-label={`Website ${seriesMode} trend over ${range}`}
            >
              {[25, 55, 85, 115].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="420"
                  y2={y}
                  stroke="var(--border-default)"
                  strokeWidth="1"
                />
              ))}
              <path
                d={linePath}
                fill="none"
                stroke="var(--chart-line)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Live session views tracked: {summary?.liveTrackedViews ?? 0}</span>
              <span className="font-mono">
                Peak: {Math.max(...activeValues).toLocaleString()}
              </span>
            </div>
          </div>

          <aside className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Device &amp; Theme Split
              </h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Mobile (390px)</span>
                  <span className="font-mono font-medium">
                    {summary?.deviceSplit.mobilePct ?? 64}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Desktop (1440px)</span>
                  <span className="font-mono font-medium">
                    {summary?.deviceSplit.desktopPct ?? 29}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Tablet (768px)</span>
                  <span className="font-mono font-medium">
                    {summary?.deviceSplit.tabletPct ?? 7}%
                  </span>
                </div>
                <div className="flex justify-between border-t border-border-default pt-2">
                  <span className="text-text-secondary">Light / Dark Theme</span>
                  <span className="font-mono font-medium">
                    {summary?.themeSplit.lightPct ?? 82}% /{" "}
                    {summary?.themeSplit.darkPct ?? 18}%
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-border-default pt-4 space-y-2">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Citizen Funnel
              </h2>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Total Visits</span>
                  <span className="font-mono">
                    {(summary?.funnel.visits ?? 18420).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Lake Detail Views</span>
                  <span className="font-mono">
                    {(summary?.funnel.lakeDetailViews ?? 9410).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Alert Subscriptions</span>
                  <span className="font-mono text-text-link">
                    {(summary?.funnel.followsSubscribed ?? 828).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Community Reports</span>
                  <span className="font-mono text-text-link">
                    {(summary?.funnel.communityReports ?? 412).toLocaleString()}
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
        </section>
      </div>
    </AppShell>
  );
}

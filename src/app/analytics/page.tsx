"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, Download } from "lucide-react";
import {
  AppShell,
  Button,
  ChartCard,
  ComparisonChartSkeleton,
  FilterChip,
  SkeletonBadge,
  SkeletonBlock,
  SkeletonRegion,
  StatusBadge,
} from "@/frontend/components";
import { ComparisonChartCard } from "@/frontend/components/domain/ComparisonChartCard";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

type Season = "Monsoon" | "Winter" | "Summer";
type ViewMode = "split" | "overlay";

function AnalyticsContent() {
  const { t, tEnum } = useI18n();
  const searchParams = useSearchParams();
  const rawSeason = searchParams.get("season");
  const initialSeason: Season =
    rawSeason === "Monsoon" || rawSeason === "Summer" ? rawSeason : "Winter";
  const rawView = searchParams.get("view");
  const initialView: ViewMode = rawView === "split" ? "split" : "overlay";

  const [season, setSeason] = React.useState<Season>(initialSeason);
  const [viewMode, setViewMode] = React.useState<ViewMode>(initialView);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (season !== "Winter") params.set("season", season);
    else params.delete("season");
    if (viewMode !== "overlay") params.set("view", viewMode);
    else params.delete("view");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `${window.location.pathname}?${qs}` : window.location.pathname
    );
  }, [season, viewMode]);
  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [lakeAId, setLakeAId] = React.useState("");
  const [lakeBId, setLakeBId] = React.useState("");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    fetch("/api/water-bodies")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: WaterBody[] }) => {
        if (!active) return;
        const items = data.items ?? [];
        setWaterBodies(items);
        const withReadings = items.filter((wb) => wb.readings.length > 0);
        const pool = withReadings.length >= 2 ? withReadings : items;
        if (pool[0]) setLakeAId((prev) => prev || pool[0].id);
        if (pool[1]) setLakeBId((prev) => prev || pool[1].id);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const lakeA = waterBodies.find((wb) => wb.id === lakeAId) ?? waterBodies[0];
  const lakeB =
    waterBodies.find((wb) => wb.id === lakeBId && wb.id !== lakeA?.id) ??
    waterBodies.find((wb) => wb.id !== lakeA?.id);
  const compared = [lakeA, lakeB].filter((wb): wb is WaterBody => Boolean(wb));

  const handleExportCsv = () => {
    const rows = [
      "WaterBody,Location,Status,WQI,TDS_ppm,Turbidity_NTU,Temp_C,Updated",
      ...waterBodies.map((wb) => {
        const tds = wb.readings.find((r) => r.parameter === "TDS")?.value ?? "";
        const turb =
          wb.readings.find((r) => r.parameter === "Turbidity")?.value ?? "";
        const temp =
          wb.readings.find((r) => r.parameter === "Temperature")?.value ?? "";
        return `"${wb.name}","${wb.location}","${wb.status}","${wb.wqi}","${tds}","${turb}","${temp}","${wb.updatedAt}"`;
      }),
    ].join("\n");

    const blob = new Blob([rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecotrack-analytics-${season.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              {t("analytics.title")}
            </h1>
            <p className="mt-1 text-base text-text-secondary">
              {t("analytics.subtitle")}
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={handleExportCsv}
            disabled={waterBodies.length === 0}
          >
            <Download className="h-4 w-4" aria-hidden />
            <span>{t("common.exportCsv")}</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={t("analytics.seasonalViewAria")}
          >
            <span className="mr-2 text-sm font-medium text-text-secondary">
              {t("analytics.seasonalViewLabel")}
            </span>
            {(["Monsoon", "Winter", "Summer"] as const).map((s) => (
              <FilterChip
                key={s}
                active={season === s}
                onClick={() => setSeason(s)}
              >
                {tEnum("season", s)}
              </FilterChip>
            ))}
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={t("analytics.chartLayoutAria")}
          >
            <FilterChip
              active={viewMode === "overlay"}
              onClick={() => setViewMode("overlay")}
            >
              {t("analytics.overlayChart")}
            </FilterChip>
            <FilterChip
              active={viewMode === "split"}
              onClick={() => setViewMode("split")}
            >
              {t("analytics.sideBySide")}
            </FilterChip>
          </div>
        </div>

        {loading ? (
          <SkeletonRegion label={t("analytics.loading")} className="space-y-6">
            <ComparisonChartSkeleton />
            <div className="grid gap-6 lg:grid-cols-2">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-1.5">
                      <SkeletonBlock className="h-6 w-36" />
                      <SkeletonBlock className="h-3.5 w-44" />
                    </div>
                    <SkeletonBadge width="w-16" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {Array.from({ length: 3 }).map((__, rIdx) => (
                      <div
                        key={rIdx}
                        className="space-y-1.5 rounded-lg border border-border-default/60 bg-bg-page p-3"
                      >
                        <SkeletonBlock className="h-3 w-12" />
                        <SkeletonBlock className="h-6 w-16" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </SkeletonRegion>
        ) : (
          <div className="space-y-6">
            {waterBodies.length >= 2 && (
              <div className="grid gap-3 rounded-lg border border-border-default bg-bg-surface p-4 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-text-secondary">
                    Water Body A
                  </span>
                  <div className="relative">
                    <select
                      value={lakeA?.id ?? ""}
                      onChange={(e) => setLakeAId(e.target.value)}
                      className="h-10 w-full appearance-none rounded-lg border border-border-default bg-bg-page pl-3 pr-9 text-sm text-text-primary"
                    >
                      {waterBodies.map((wb) => (
                        <option key={wb.id} value={wb.id}>
                          {wb.name} ({wb.location})
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
                      aria-hidden
                    />
                  </div>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-text-secondary">
                    Water Body B
                  </span>
                  <div className="relative">
                    <select
                      value={lakeB?.id ?? ""}
                      onChange={(e) => setLakeBId(e.target.value)}
                      className="h-10 w-full appearance-none rounded-lg border border-border-default bg-bg-page pl-3 pr-9 text-sm text-text-primary"
                    >
                      {waterBodies
                        .filter((wb) => wb.id !== lakeA?.id)
                        .map((wb) => (
                          <option key={wb.id} value={wb.id}>
                            {wb.name} ({wb.location})
                          </option>
                        ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
                      aria-hidden
                    />
                  </div>
                </label>
              </div>
            )}

            {viewMode === "overlay" && compared.length >= 2 && (
              <ComparisonChartCard
                lakeA={compared[0]}
                lakeB={compared[1]}
                season={season}
              />
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              {compared.map((wb) => (
                <section
                  key={wb.id}
                  className="min-w-0 space-y-4 rounded-lg border border-border-default bg-bg-surface p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-text-primary">
                        {wb.name}
                      </h2>
                      <p className="text-xs text-text-secondary">
                        {t("analytics.baseline", {
                          location: wb.location,
                          season: tEnum("season", season),
                        })}
                      </p>
                    </div>
                    <StatusBadge status={wb.status} />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {wb.readings.map((r) => (
                      <div
                        key={r.parameter}
                        className="rounded-lg bg-bg-subtle p-3"
                      >
                        <div className="text-xs text-text-secondary">
                          {tEnum("parameter", r.parameter)}
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-text-primary">
                          {r.value}{" "}
                          <span className="text-xs font-normal text-text-secondary">
                            {r.unit}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {viewMode === "split" && <ChartCard waterBodySlug={wb.slug} />}
                </section>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function AnalyticsPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-bg-page" />}>
      <AnalyticsContent />
    </React.Suspense>
  );
}

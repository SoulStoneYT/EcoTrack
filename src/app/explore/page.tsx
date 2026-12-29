"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AppShell,
  ExploreContentSkeleton,
  FilterChip,
  LakeCard,
  SearchField,
  SkeletonBadge,
  SkeletonBlock,
  SkeletonRegion,
  TooltipProvider,
  WaterMap,
} from "@/frontend/components";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import type { MapLayerMode } from "@/frontend/components/domain/LeafletWaterMap";
import { useI18n } from "@/i18n";

type ExploreFilter = "all" | "good" | "iot" | "sat";

function syncUrl(updates: Record<string, string>) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(updates)) {
    if (v) params.set(k, v);
    else params.delete(k);
  }
  const qs = params.toString();
  const next = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", next);
}

function ExploreContent({
  initialQuery,
  initialFilter,
  initialLake,
  initialMap,
}: {
  initialQuery: string;
  initialFilter: ExploreFilter;
  initialLake: string;
  initialMap: MapLayerMode;
}) {
  const { t, tEnum, tTimeLabel } = useI18n();
  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState(initialQuery);
  const [filter, setFilter] = React.useState<ExploreFilter>(initialFilter);
  const [selectedId, setSelectedId] = React.useState<string>(initialLake);
  const [mapLayer, setMapLayer] = React.useState<MapLayerMode>(initialMap);
  const mapSectionRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    syncUrl({
      q: query.trim(),
      filter: filter === "all" ? "" : filter,
      lake: selectedId,
      map: mapLayer === "pins" ? "" : mapLayer,
    });
  }, [query, filter, selectedId, mapLayer]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/water-bodies")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: WaterBody[] }) => {
        if (!active) return;
        const items = data.items ?? [];
        setWaterBodies(items);
        if (items[0]) {
          setSelectedId((prev) =>
            prev && items.some((w) => w.id === prev || w.slug === prev)
              ? items.find((w) => w.id === prev || w.slug === prev)!.id
              : items[0].id
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = waterBodies.filter((wb) => {
    const matchesFilter =
      filter === "all"
        ? true
        : filter === "good"
          ? wb.status === "good"
          : filter === "iot"
            ? wb.sourceType !== "Satellite only"
            : wb.sourceType === "Satellite only";
    const matchesQuery =
      !query.trim() ||
      wb.name.toLowerCase().includes(query.toLowerCase()) ||
      wb.location.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  });

  const selectedLake =
    waterBodies.find((w) => w.id === selectedId) ?? filtered[0] ?? waterBodies[0];

  return (
        <div className="flex flex-col lg:h-[calc(100vh-4rem)] lg:flex-row">
          <aside className="w-full shrink-0 space-y-4 border-b border-border-default bg-bg-surface p-4 md:p-6 lg:w-[420px] lg:overflow-y-auto lg:border-r lg:border-b-0">
            <div>
              <h1 className="font-display text-2xl font-semibold text-text-primary">
                {t("explore.title")}
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                {loading
                  ? t("explore.loadingZones")
                  : t("explore.monitoredCount", { count: filtered.length })}
              </p>
            </div>

            <SearchField
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              placeholder={t("common.searchWaterBody")}
              aria-label={t("common.searchWaterBody")}
            />

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={t("explore.filterAria")}
            >
              <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
                {t("explore.filterAll")}
              </FilterChip>
              <FilterChip active={filter === "good"} onClick={() => setFilter("good")}>
                {t("explore.filterGood")}
              </FilterChip>
              <FilterChip active={filter === "iot"} onClick={() => setFilter("iot")}>
                {t("explore.filterIot")}
              </FilterChip>
              <FilterChip active={filter === "sat"} onClick={() => setFilter("sat")}>
                {t("explore.filterSat")}
              </FilterChip>
            </div>

            <div className="space-y-3">
              {loading ? (
                <SkeletonRegion label={t("explore.loadingList")} className="space-y-3">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-lg border border-border-default bg-bg-surface p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <SkeletonBlock className="h-5 w-40" />
                        <SkeletonBadge width="w-16" height="h-5" />
                      </div>
                      <SkeletonBlock className="h-3.5 w-48" />
                      <SkeletonBlock className="h-3 w-36" />
                    </div>
                  ))}
                </SkeletonRegion>
              ) : (
                filtered.map((wb) => {
                  const active = wb.id === selectedId;
                  const timeLabel = tTimeLabel(wb.updatedAt);
                  const readingLine = wb.readings[0]
                    ? `TDS ${wb.readings[0].value} ${wb.readings[0].unit} · ${timeLabel}`
                    : t("explore.waterExtentLine", {
                        extent: wb.satellite.waterExtentHa,
                        time: timeLabel,
                      });
                  const badgeText =
                    wb.wqi > 0 && wb.status !== "nodata"
                      ? `WQI ${wb.wqi}`
                      : wb.sourceType === "Satellite only"
                        ? t("common.satOnly")
                        : tEnum("source", wb.sourceType);
                  return (
                    <div
                      key={wb.id}
                      className={[
                        "overflow-hidden rounded-lg bg-bg-surface transition-colors",
                        active
                          ? "border-2 border-text-primary"
                          : "border border-border-default hover:border-border-strong",
                      ].join(" ")}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(wb.id)}
                        aria-pressed={active}
                        className="w-full p-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-text-primary"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-display text-base font-medium text-text-primary">
                            {wb.name}
                          </div>
                          <span className="shrink-0 rounded-full border border-border-default bg-bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-text-secondary">
                            {badgeText}
                          </span>
                        </div>
                        <div className="mt-0.5 text-sm text-text-secondary">
                          {wb.location} · {tEnum("source", wb.sourceType)}
                        </div>
                        <div className="mt-1 font-mono text-xs text-text-link">
                          {readingLine}
                        </div>
                      </button>

                      {active && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-border-default bg-bg-subtle/40 px-4 py-2.5">
                          <Link
                            href={`/water-bodies/${wb.slug}`}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-bg-brand px-3.5 text-xs font-medium text-text-on-brand transition-colors hover:bg-bg-brand-strong md:min-h-[34px]"
                          >
                            {t("explore.viewDetails")}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              mapSectionRef.current?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                              })
                            }
                            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-strong bg-bg-surface px-3.5 text-xs font-medium text-text-primary transition-colors hover:bg-bg-subtle cursor-pointer lg:hidden"
                          >
                            {t("explore.showOnMap")}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          <div ref={mapSectionRef} className="relative flex-1 scroll-mt-20 p-4 lg:p-6">
            <WaterMap
              waterBodies={filtered}
              selectedId={selectedId}
              layer={mapLayer}
              onLayerChange={setMapLayer}
              onSelect={(wb) => setSelectedId(wb.id)}
              className="h-[340px] lg:h-full"
            />

            {selectedLake && (
              <div className="mt-4 lg:absolute lg:bottom-10 lg:left-10 lg:mt-0 lg:w-72">
                <LakeCard waterBody={selectedLake} variant="elevated" headingAs="h2" />
              </div>
            )}
          </div>
        </div>
  );
}

function ExploreWithParams() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const rawFilter = searchParams.get("filter");
  const initialFilter: ExploreFilter =
    rawFilter === "good" || rawFilter === "iot" || rawFilter === "sat"
      ? rawFilter
      : "all";
  const initialLake = searchParams.get("lake") ?? "";
  const rawMap = searchParams.get("map");
  const initialMap: MapLayerMode =
    rawMap === "heatmap" || rawMap === "satellite" ? rawMap : "pins";
  return (
    <ExploreContent
      key={q}
      initialQuery={q}
      initialFilter={initialFilter}
      initialLake={initialLake}
      initialMap={initialMap}
    />
  );
}

export default function ExplorePage() {
  return (
    <TooltipProvider>
      <AppShell>
        <React.Suspense fallback={<ExploreContentSkeleton />}>
          <ExploreWithParams />
        </React.Suspense>
      </AppShell>
    </TooltipProvider>
  );
}

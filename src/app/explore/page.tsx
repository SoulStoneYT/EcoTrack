"use client";

import * as React from "react";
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

function ExploreContent({ initialQuery }: { initialQuery: string }) {
  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState(initialQuery);
  const [filter, setFilter] = React.useState<"all" | "good" | "iot" | "sat">("all");
  const [selectedId, setSelectedId] = React.useState<string>("");

  React.useEffect(() => {
    let active = true;
    fetch("/api/water-bodies")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: WaterBody[] }) => {
        if (!active) return;
        const items = data.items ?? [];
        setWaterBodies(items);
        if (items[0]) setSelectedId(items[0].id);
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
                Explore water bodies
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                {loading
                  ? "Loading monitored zones..."
                  : `${filtered.length} monitored · Maharashtra`}
              </p>
            </div>

            <SearchField
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              placeholder="Search a water body"
              aria-label="Search a water body"
            />

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter water bodies"
            >
              <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
                All
              </FilterChip>
              <FilterChip active={filter === "good"} onClick={() => setFilter("good")}>
                Good
              </FilterChip>
              <FilterChip active={filter === "iot"} onClick={() => setFilter("iot")}>
                IoT sensor
              </FilterChip>
              <FilterChip active={filter === "sat"} onClick={() => setFilter("sat")}>
                Sat only
              </FilterChip>
            </div>

            <div className="space-y-3">
              {loading ? (
                <SkeletonRegion label="Loading monitored water bodies" className="space-y-3">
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
                  const readingLine = wb.readings[0]
                    ? `TDS ${wb.readings[0].value} ${wb.readings[0].unit} · ${wb.updatedAt}`
                    : `Water extent ${wb.satellite.waterExtentHa} · ${wb.updatedAt}`;
                  const badgeText =
                    wb.wqi > 0 ? `WQI ${wb.wqi}` : "Sat only";
                  return (
                    <button
                      key={wb.id}
                      type="button"
                      onClick={() => setSelectedId(wb.id)}
                      aria-pressed={active}
                      className={[
                        "w-full rounded-lg bg-bg-surface p-4 text-left transition-colors cursor-pointer",
                        active
                          ? "border-2 border-text-primary"
                          : "border border-border-default hover:border-border-strong",
                      ].join(" ")}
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
                        {wb.location} · {wb.sourceType}
                      </div>
                      <div className="mt-1 font-mono text-xs text-text-link">
                        {readingLine}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <div className="relative flex-1 p-4 lg:p-6">
            <WaterMap
              waterBodies={filtered}
              selectedId={selectedId}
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
  return <ExploreContent key={q} initialQuery={q} />;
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

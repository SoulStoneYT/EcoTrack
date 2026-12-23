"use client";

import * as React from "react";
import {
  AppShell,
  FilterChip,
  LakeCard,
  SearchField,
  TooltipProvider,
  WaterMap,
} from "@/frontend/components";
import { WATER_BODIES } from "@/frontend/data/mock-ecotrack";

export default function ExplorePage() {
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "good" | "iot">("all");
  const [selectedId, setSelectedId] = React.useState(WATER_BODIES[0].id);

  const filtered = WATER_BODIES.filter((wb) => {
    const matchesFilter =
      filter === "all"
        ? true
        : filter === "good"
          ? wb.status === "good"
          : wb.sourceType !== "Satellite only";
    const matchesQuery =
      !query.trim() ||
      wb.name.toLowerCase().includes(query.toLowerCase()) ||
      wb.location.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  });

  const selectedLake =
    WATER_BODIES.find((w) => w.id === selectedId) ?? WATER_BODIES[0];

  return (
    <TooltipProvider>
      <AppShell>
        <div className="flex flex-col lg:h-[calc(100vh-4rem)] lg:flex-row">
          {/* Left Sidebar (Desktop 420px) */}
          <aside className="w-full shrink-0 space-y-4 border-b border-border-default bg-bg-surface p-4 md:p-6 lg:w-[420px] lg:overflow-y-auto lg:border-r lg:border-b-0">
            <div>
              <h1 className="font-display text-2xl font-semibold text-text-primary">
                Explore water bodies
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                {filtered.length} monitored · Mumbai, Maharashtra
              </p>
            </div>

            <SearchField
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              placeholder="Search a water body"
              aria-label="Search a water body"
            />

            <div className="flex flex-wrap gap-2">
              <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
                All
              </FilterChip>
              <FilterChip active={filter === "good"} onClick={() => setFilter("good")}>
                Good
              </FilterChip>
              <FilterChip active={filter === "iot"} onClick={() => setFilter("iot")}>
                IoT sensor
              </FilterChip>
            </div>

            <div className="space-y-3">
              {filtered.map((wb) => {
                const active = wb.id === selectedId;
                const readingLine = wb.readings[0]
                  ? `TDS ${wb.readings[0].value} ${wb.readings[0].unit} · ${wb.updatedAt}`
                  : `Water extent ${wb.satellite.waterExtentHa} · ${wb.updatedAt}`;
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
                    <div className="font-display text-base font-medium text-text-primary">
                      {wb.name}
                    </div>
                    <div className="mt-0.5 text-sm text-text-secondary">
                      {wb.location} · {wb.sourceType} · {wb.status.toUpperCase()}
                    </div>
                    <div className="mt-1 font-mono text-xs text-text-link">
                      {readingLine}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Split Map + Floating Preview */}
          <div className="relative flex-1 p-4 lg:p-6">
            <WaterMap
              waterBodies={filtered}
              selectedId={selectedId}
              onSelect={(wb) => setSelectedId(wb.id)}
              className="h-[340px] lg:h-full"
            />

            <div className="mt-4 lg:absolute lg:bottom-10 lg:left-10 lg:z-[400] lg:mt-0 lg:w-72">
              <LakeCard waterBody={selectedLake} variant="elevated" />
            </div>
          </div>
        </div>
      </AppShell>
    </TooltipProvider>
  );
}

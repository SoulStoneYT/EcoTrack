"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCard,
  AppShell,
  Button,
  LakeCard,
  ReportCard,
  SearchField,
  TooltipProvider,
  WaterMap,
} from "@/frontend/components";
import { ALERTS, REPORTS, WATER_BODIES } from "@/frontend/data/mock-ecotrack";

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [selectedLakeId, setSelectedLakeId] = React.useState("wb-powai");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(query.trim() ? `/explore?q=${encodeURIComponent(query)}` : "/explore");
  };

  return (
    <TooltipProvider>
      <AppShell>
        <div className="mx-auto max-w-[1280px] space-y-12 px-4 py-8 md:px-6 xl:px-20">
          {/* Hero */}
          <section className="space-y-5 rounded-2xl bg-bg-accent-tint p-6 md:p-10">
            <h1 className="font-display text-2xl font-bold leading-tight text-text-primary sm:text-3xl md:max-w-2xl md:text-[40px]">
              Check local water quality
            </h1>
            <p className="max-w-2xl text-base text-text-secondary md:text-lg">
              Live sensor readings and satellite observations for lakes, rivers,
              ponds, and reservoirs.
            </p>
            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="w-full sm:max-w-md">
                <SearchField
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onClear={() => setQuery("")}
                  placeholder="Search a water body"
                  aria-label="Search a water body"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="primary">
                  Explore map
                </Button>
                <Link
                  href="/satellite"
                  className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary px-[22px] text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
                >
                  View satellite data
                </Link>
              </div>
            </form>
          </section>

          {/* Platform Statistics */}
          <section aria-label="Platform statistics" className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 md:gap-6">
            {[
              { value: "12", label: "Water bodies" },
              { value: "28", label: "Active sensor nodes" },
              { value: "3", label: "Active alerts" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-border-default bg-bg-surface p-4 md:p-6"
              >
                <div className="font-mono text-2xl font-bold text-text-primary md:text-3xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs text-text-secondary md:text-sm">
                  {stat.label}
                </div>
              </div>
            ))}
          </section>

          {/* Featured Water Bodies */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-text-primary">
                Featured water bodies
              </h2>
              <Link
                href="/directory"
                className="text-sm font-medium text-text-link hover:underline"
              >
                See all
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {WATER_BODIES.map((wb, i) => (
                <LakeCard
                  key={wb.id}
                  waterBody={wb}
                  variant={i === 0 ? "elevated" : "default"}
                />
              ))}
            </div>
          </section>

          {/* Explore the Map */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-text-primary">
                Explore the map
              </h2>
              <Link
                href="/explore"
                className="text-sm font-medium text-text-link hover:underline"
              >
                Open explorer
              </Link>
            </div>
            <WaterMap
              waterBodies={WATER_BODIES}
              selectedId={selectedLakeId}
              onSelect={(wb) => setSelectedLakeId(wb.id)}
              className="h-[260px] md:h-[320px]"
            />
          </section>

          {/* Updates and Reports */}
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-text-primary">
                  Recent updates
                </h2>
                <Link
                  href="/alerts"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  All alerts
                </Link>
              </div>
              <AlertCard alert={ALERTS[0]} />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-text-primary">
                  Latest reports
                </h2>
                <Link
                  href="/reports"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  All reports
                </Link>
              </div>
              <ReportCard report={REPORTS[0]} />
            </div>
          </section>

          {/* How EcoTrack Works */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-text-primary">
                How EcoTrack works
              </h2>
              <Link
                href="/methods"
                className="text-sm font-medium text-text-link hover:underline"
              >
                Read methods
              </Link>
            </div>
            <div className="divide-y divide-border-default rounded-lg border border-border-default bg-bg-surface">
              {[
                {
                  title: "Live IoT water sensors",
                  desc: "ESP32 sensor nodes in the water send live TDS, turbidity, and temperature readings.",
                },
                {
                  title: "Sentinel-2 satellite context",
                  desc: "Satellite observations and historical trends add surface-area and turbidity context to each reading.",
                },
                {
                  title: "Threshold alerts",
                  desc: "Follow a water body to receive alerts when thresholds or sudden changes occur.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col gap-1 p-5 sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <h3 className="font-display text-base font-semibold text-text-primary sm:w-56 shrink-0">
                    {item.title}
                  </h3>
                  <p className="text-sm text-text-secondary">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </AppShell>
    </TooltipProvider>
  );
}

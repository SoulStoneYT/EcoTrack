"use client";

import * as React from "react";
import Link from "next/link";
import {
  AppShell,
  DataTable,
  FilterChip,
  ListRow,
  SearchField,
  SourceTag,
  StatusBadge,
} from "@/frontend/components";
import { WATER_BODIES, type WaterBody } from "@/frontend/data/mock-ecotrack";

export default function DirectoryPage() {
  const [query, setQuery] = React.useState("");
  const [sourceFilter, setSourceFilter] = React.useState<
    "all" | "IoT + Satellite" | "Satellite only"
  >("all");

  const filtered = WATER_BODIES.filter((wb) => {
    const matchesSource =
      sourceFilter === "all" || wb.sourceType === sourceFilter;
    const matchesQuery =
      !query.trim() ||
      wb.name.toLowerCase().includes(query.toLowerCase()) ||
      wb.location.toLowerCase().includes(query.toLowerCase());
    return matchesSource && matchesQuery;
  });

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Water Bodies Directory
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            Browse all monitored lakes, rivers, ponds &amp; reservoirs in
            Maharashtra.
          </p>
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="w-full md:max-w-sm">
            <SearchField
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              placeholder="Search a water body"
              aria-label="Search a water body"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(["all", "IoT + Satellite", "Satellite only"] as const).map(
              (f) => (
                <FilterChip
                  key={f}
                  active={sourceFilter === f}
                  onClick={() => setSourceFilter(f)}
                >
                  {f === "all" ? "All" : f}
                </FilterChip>
              )
            )}
          </div>
        </div>

        {/* Mobile List */}
        <div className="rounded-lg border border-border-default bg-bg-surface md:hidden">
          {filtered.map((wb) => (
            <Link key={wb.id} href={`/water-bodies/${wb.slug}`}>
              <ListRow
                title={wb.name}
                description={`${wb.location} · ${wb.sourceType} · ${wb.updatedAt}`}
                trailing={<StatusBadge status={wb.status} />}
              />
            </Link>
          ))}
        </div>

        {/* Tablet & Desktop Table */}
        <div className="hidden md:block">
          <DataTable<WaterBody>
            caption="Water bodies directory"
            rows={filtered}
            rowKey={(wb) => wb.id}
            columns={[
              {
                key: "name",
                header: "Water Body",
                render: (wb) => (
                  <Link
                    href={`/water-bodies/${wb.slug}`}
                    className="font-medium text-text-primary hover:text-text-link"
                  >
                    {wb.name} ({wb.sourceType})
                  </Link>
                ),
              },
              {
                key: "location",
                header: "Location",
                render: (wb) => (
                  <span className="text-text-secondary">{wb.location}</span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (wb) => <StatusBadge status={wb.status} />,
              },
              {
                key: "source",
                header: "Source",
                render: (wb) => <SourceTag>{wb.sourceType}</SourceTag>,
              },
              {
                key: "latest",
                header: "Latest Readings",
                render: (wb) =>
                  wb.readings.length > 0 ? (
                    <span className="font-mono text-xs text-text-primary">
                      {wb.readings[0].value} {wb.readings[0].unit} ·{" "}
                      {wb.readings[1]?.value} {wb.readings[1]?.unit} ·{" "}
                      {wb.updatedAt}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-text-secondary">
                      {wb.satellite.waterExtentHa} · {wb.updatedAt}
                    </span>
                  ),
              },
            ]}
          />
        </div>
      </div>
    </AppShell>
  );
}

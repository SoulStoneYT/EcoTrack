"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AppShell,
  DataTable,
  DataTableSkeleton,
  FilterChip,
  ListRow,
  ListRowSkeleton,
  SearchField,
  SkeletonRegion,
  SourceTag,
  StatusBadge,
} from "@/frontend/components";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

type SourceFilter = "all" | "IoT + Satellite" | "Satellite only";

function DirectoryContent() {
  const { t, tEnum, tTimeLabel } = useI18n();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const rawSource = searchParams.get("source");
  const initialSource: SourceFilter =
    rawSource === "IoT + Satellite" || rawSource === "Satellite only"
      ? rawSource
      : "all";

  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState(initialQuery);
  const [sourceFilter, setSourceFilter] = React.useState<SourceFilter>(initialSource);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (query.trim()) params.set("q", query.trim());
    else params.delete("q");
    if (sourceFilter !== "all") params.set("source", sourceFilter);
    else params.delete("source");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `${window.location.pathname}?${qs}` : window.location.pathname
    );
  }, [query, sourceFilter]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/water-bodies")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: WaterBody[] }) => {
        if (active) setWaterBodies(data.items ?? []);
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
            {t("directory.title")}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {t("directory.subtitle")}
          </p>
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="w-full md:max-w-sm">
            <SearchField
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              placeholder={t("common.searchWaterBody")}
              aria-label={t("common.searchWaterBody")}
            />
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={t("directory.filterAria")}
          >
            {(["all", "IoT + Satellite", "Satellite only"] as const).map(
              (f) => (
                <FilterChip
                  key={f}
                  active={sourceFilter === f}
                  onClick={() => setSourceFilter(f)}
                >
                  {f === "all" ? t("common.all") : tEnum("source", f)}
                </FilterChip>
              )
            )}
          </div>
        </div>

        {loading ? (
          <>
            <SkeletonRegion
              label={t("directory.loading")}
              className="rounded-lg border border-border-default bg-bg-surface md:hidden"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <ListRowSkeleton key={idx} />
              ))}
            </SkeletonRegion>
            <div className="hidden md:block">
              <DataTableSkeleton
                columns={5}
                rows={8}
                label={t("directory.loading")}
              />
            </div>
          </>
        ) : (
          <>
            <div className="rounded-lg border border-border-default bg-bg-surface md:hidden">
              {filtered.map((wb) => (
                <Link key={wb.id} href={`/water-bodies/${wb.slug}`}>
                  <ListRow
                    title={wb.name}
                    description={`${wb.location} · ${tEnum("source", wb.sourceType)} · ${tTimeLabel(wb.updatedAt)}`}
                    trailing={<StatusBadge status={wb.status} />}
                  />
                </Link>
              ))}
            </div>

            <div className="hidden md:block">
              <DataTable<WaterBody>
                caption={t("directory.caption")}
                rows={filtered}
                rowKey={(wb) => wb.id}
                columns={[
                  {
                    key: "name",
                    header: t("directory.colWaterBody"),
                    render: (wb) => (
                      <Link
                        href={`/water-bodies/${wb.slug}`}
                        className="font-medium text-text-primary hover:text-text-link"
                      >
                        {wb.name}
                      </Link>
                    ),
                  },
                  {
                    key: "location",
                    header: t("directory.colLocation"),
                    render: (wb) => (
                      <span className="text-text-secondary">{wb.location}</span>
                    ),
                  },
                  {
                    key: "status",
                    header: t("directory.colStatus"),
                    render: (wb) => <StatusBadge status={wb.status} />,
                  },
                  {
                    key: "source",
                    header: t("directory.colSource"),
                    render: (wb) => <SourceTag>{wb.sourceType}</SourceTag>,
                  },
                  {
                    key: "latest",
                    header: t("directory.colLatest"),
                    render: (wb) =>
                      wb.readings.length > 0 ? (
                        <span className="font-mono text-xs text-text-primary">
                          {wb.readings[0].value} {wb.readings[0].unit} ·{" "}
                          {wb.readings[1]?.value} {wb.readings[1]?.unit} ·{" "}
                          {tTimeLabel(wb.updatedAt)}
                        </span>
                      ) : (
                        <span className="font-mono text-xs text-text-secondary">
                          {wb.satellite.waterExtentHa} · {tTimeLabel(wb.updatedAt)}
                        </span>
                      ),
                  },
                ]}
              />
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function DirectoryPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-bg-page" />}>
      <DirectoryContent />
    </React.Suspense>
  );
}

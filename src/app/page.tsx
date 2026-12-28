"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCard,
  AlertCardSkeleton,
  AppShell,
  Button,
  LakeCard,
  LakeCardSkeleton,
  ReportCard,
  ReportCardSkeleton,
  SearchField,
  SkeletonBlock,
  SkeletonRegion,
  TooltipProvider,
  WaterMap,
} from "@/frontend/components";
import type {
  AlertItem,
  ReportSummary,
  WaterBody,
} from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export default function HomePage() {
  const router = useRouter();
  const { t } = useI18n();
  const [query, setQuery] = React.useState("");
  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [alerts, setAlerts] = React.useState<AlertItem[]>([]);
  const [reports, setReports] = React.useState<ReportSummary[]>([]);
  const [nodeCount, setNodeCount] = React.useState<number | null>(null);
  const [selectedLakeId, setSelectedLakeId] = React.useState<string>("wb-powai");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/water-bodies").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/alerts?limit=2").then((r) => (r.ok ? r.json() : { alerts: [] })),
      fetch("/api/reports").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/nodes").then((r) => (r.ok ? r.json() : { items: [] })),
    ])
      .then(([wbRes, alertRes, repRes, nodeRes]) => {
        if (!active) return;
        const wbs = (wbRes.items ?? []) as WaterBody[];
        setWaterBodies(wbs);
        if (wbs[0]) setSelectedLakeId(wbs[0].id);
        setAlerts((alertRes.alerts ?? []) as AlertItem[]);
        setReports((repRes.items ?? []) as ReportSummary[]);
        setNodeCount(Array.isArray(nodeRes.items) ? nodeRes.items.length : 0);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const featuredLakes = React.useMemo(() => {
    return [...waterBodies]
      .sort((a, b) => {
        const aIot = a.sourceType !== "Satellite only" ? 0 : 1;
        const bIot = b.sourceType !== "Satellite only" ? 0 : 1;
        if (aIot !== bIot) return aIot - bIot;
        const aHasWqi = a.wqi > 0 ? 0 : 1;
        const bHasWqi = b.wqi > 0 ? 0 : 1;
        if (aHasWqi !== bHasWqi) return aHasWqi - bHasWqi;
        return b.wqi - a.wqi;
      })
      .slice(0, 3);
  }, [waterBodies]);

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
              {t("home.heroTitle")}
            </h1>
            <p className="max-w-2xl text-base text-text-secondary md:text-lg">
              {t("home.heroSubtitle")}
            </p>
            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-3 lg:flex-row lg:items-center"
            >
              <div className="w-full lg:max-w-md">
                <SearchField
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onClear={() => setQuery("")}
                  placeholder={t("common.searchWaterBody")}
                  aria-label={t("common.searchWaterBody")}
                />
              </div>
              <div className="flex flex-wrap shrink-0 gap-2">
                <Button type="submit" variant="primary">
                  {t("home.exploreMap")}
                </Button>
                <Link
                  href="/satellite"
                  className="inline-flex h-[42px] shrink-0 items-center justify-center rounded-lg border border-text-primary px-[22px] text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
                >
                  {t("home.viewSatellite")}
                </Link>
              </div>
            </form>
          </section>

          {/* Platform Statistics */}
          <section aria-label={t("home.statsAria")} className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 md:gap-6">
            {[
              { value: loading ? null : String(waterBodies.length), label: t("home.statWaterBodies") },
              { value: loading || nodeCount === null ? null : String(nodeCount), label: t("home.statActiveNodes") },
              { value: loading ? null : String(alerts.length), label: t("home.statActiveAlerts") },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-border-default bg-bg-surface p-4 md:p-6"
              >
                {stat.value === null ? (
                  <SkeletonBlock className="h-8 w-16 md:h-9 md:w-20" />
                ) : (
                  <div className="font-mono text-2xl font-bold text-text-primary md:text-3xl">
                    {stat.value}
                  </div>
                )}
                <div className="mt-1 text-xs text-text-secondary md:text-sm">
                  {stat.label}
                </div>
              </div>
            ))}
          </section>

          {/* Featured Water Bodies */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-text-primary">
                  {t("home.featuredTitle")}
                </h2>
                {waterBodies.length > 0 && (
                  <p className="mt-0.5 text-sm text-text-secondary">
                    {t("home.featuredCount", {
                      shown: featuredLakes.length,
                      total: waterBodies.length,
                    })}
                  </p>
                )}
              </div>
              <Link
                href="/directory"
                className="text-sm font-medium text-text-link hover:underline"
              >
                {t("home.directoryLink")}
              </Link>
            </div>
            {loading ? (
              <SkeletonRegion
                label={t("home.loadingWaterBodies")}
                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                <LakeCardSkeleton />
                <LakeCardSkeleton />
                <LakeCardSkeleton />
              </SkeletonRegion>
            ) : featuredLakes.length > 0 ? (
              <div className="space-y-5">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {featuredLakes.map((wb) => (
                    <LakeCard key={wb.id} waterBody={wb} />
                  ))}
                </div>
                {waterBodies.length > 3 && (
                  <div className="flex justify-center">
                    <Link
                      href="/explore"
                      className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary bg-bg-surface px-[22px] text-sm font-medium text-text-primary transition-colors hover:bg-text-primary/5"
                    >
                      {t("home.exploreAll", { count: waterBodies.length })}
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
                {t("home.noWaterBodies")}
              </div>
            )}
          </section>

          {/* Explore the Map */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-text-primary">
                {t("home.exploreMapTitle")}
              </h2>
              <Link
                href="/explore"
                className="text-sm font-medium text-text-link hover:underline"
              >
                {t("home.openExplorer")}
              </Link>
            </div>
            <WaterMap
              waterBodies={waterBodies}
              selectedId={selectedLakeId}
              onSelect={(wb) => setSelectedLakeId(wb.id)}
              className="h-[380px] md:h-[440px]"
            />
          </section>

          {/* Updates and Reports */}
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-text-primary">
                  {t("home.recentUpdates")}
                </h2>
                <Link
                  href="/alerts"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  {t("home.allAlerts")}
                </Link>
              </div>
              {loading ? (
                <SkeletonRegion label={t("home.loadingAlerts")}>
                  <AlertCardSkeleton />
                </SkeletonRegion>
              ) : alerts[0] ? (
                <AlertCard alert={alerts[0]} />
              ) : (
                <div className="rounded-lg border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
                  {t("home.noActiveAlerts")}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold text-text-primary">
                  {t("home.latestReports")}
                </h2>
                <Link
                  href="/reports"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  {t("home.allReports")}
                </Link>
              </div>
              {loading ? (
                <SkeletonRegion label={t("home.loadingReports")}>
                  <ReportCardSkeleton />
                </SkeletonRegion>
              ) : reports[0] ? (
                <ReportCard report={reports[0]} />
              ) : (
                <div className="rounded-lg border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
                  {t("home.noReports")}
                </div>
              )}
            </div>
          </section>

          {/* How EcoTrack Works */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-text-primary">
                {t("home.howItWorksTitle")}
              </h2>
              <Link
                href="/methods"
                className="text-sm font-medium text-text-link hover:underline"
              >
                {t("home.readMethods")}
              </Link>
            </div>
            <div className="divide-y divide-border-default rounded-lg border border-border-default bg-bg-surface">
              {[
                {
                  title: t("home.step1Title"),
                  desc: t("home.step1Desc"),
                },
                {
                  title: t("home.step2Title"),
                  desc: t("home.step2Desc"),
                },
                {
                  title: t("home.step3Title"),
                  desc: t("home.step3Desc"),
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

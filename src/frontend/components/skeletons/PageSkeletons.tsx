import * as React from "react";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import {
  AlertCardSkeleton,
  AuthCardSkeleton,
  ChartCardSkeleton,
  ComparisonChartSkeleton,
  ComplianceAndRemediationSkeleton,
  DataTableSkeleton,
  ESP32NodeCardSkeleton,
  InspectorDrawerSkeleton,
  LakeCardSkeleton,
  ListRowSkeleton,
  ReadingCardSkeleton,
  ReportCardSkeleton,
  StatCardSkeleton,
  WaterMapSkeleton,
} from "./DomainSkeletons";
import {
  SkeletonBadge,
  SkeletonBlock,
  SkeletonButton,
  SkeletonRegion,
  SkeletonText,
} from "./SkeletonPrimitives";

/* -------------------------------------------------------------------------- */
/* Public & Citizen Page Skeletons                                            */
/* -------------------------------------------------------------------------- */

export function HomePageSkeleton() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-12 px-4 py-8 md:px-6 xl:px-20">
        {/* Hero skeleton */}
        <SkeletonRegion
          label="Loading EcoTrack homepage"
          className="space-y-5 rounded-2xl bg-bg-accent-tint p-6 md:p-10"
        >
          <SkeletonBlock className="h-10 w-3/4 max-w-md md:h-12" />
          <SkeletonText lines={2} className="max-w-xl" />
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <SkeletonBlock className="h-[42px] w-full rounded-lg lg:max-w-md" />
            <div className="flex gap-2">
              <SkeletonButton width="w-32" />
              <SkeletonButton width="w-36" />
            </div>
          </div>
        </SkeletonRegion>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 md:gap-6">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>

        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <SkeletonBlock className="h-7 w-56" />
            <SkeletonBlock className="h-4 w-20" />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <LakeCardSkeleton />
            <LakeCardSkeleton />
            <LakeCardSkeleton />
          </div>
        </section>

        <WaterMapSkeleton className="h-[380px] md:h-[440px]" />

        <div className="grid gap-6 lg:grid-cols-2">
          <AlertCardSkeleton />
          <ReportCardSkeleton />
        </div>
      </div>
    </AppShell>
  );
}

export function ExploreContentSkeleton() {
  return (
    <SkeletonRegion
      label="Loading map explorer"
      className="flex flex-col lg:h-[calc(100vh-4rem)] lg:flex-row"
    >
      <aside className="w-full shrink-0 space-y-4 border-b border-border-default bg-bg-surface p-4 md:p-6 lg:w-[420px] lg:overflow-hidden lg:border-r lg:border-b-0">
        <div className="space-y-2">
          <SkeletonBlock className="h-7 w-52" />
          <SkeletonBlock className="h-4 w-40" />
        </div>
        <SkeletonBlock className="h-[42px] w-full rounded-lg" />
        <div className="flex flex-wrap gap-2">
          <SkeletonBadge width="w-12" height="h-8" />
          <SkeletonBadge width="w-16" height="h-8" />
          <SkeletonBadge width="w-22" height="h-8" />
          <SkeletonBadge width="w-20" height="h-8" />
        </div>
        <div className="space-y-3">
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
        </div>
      </aside>
      <div className="relative flex-1 p-4 lg:p-6">
        <WaterMapSkeleton className="h-[340px] lg:h-full" />
      </div>
    </SkeletonRegion>
  );
}

export function ExplorePageSkeleton() {
  return (
    <AppShell>
      <ExploreContentSkeleton />
    </AppShell>
  );
}

export function DashboardPageSkeleton() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
          <div className="min-w-0 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <SkeletonBlock className="h-9 w-48" />
              <SkeletonButton width="w-28" />
            </div>
            <div className="space-y-4">
              <SkeletonBlock className="h-6 w-60" />
              <div className="grid gap-6 sm:grid-cols-2">
                <LakeCardSkeleton variant="elevated" />
                <LakeCardSkeleton />
              </div>
            </div>
            <div className="space-y-4">
              <SkeletonBlock className="h-6 w-36" />
              <ReportCardSkeleton />
            </div>
          </div>
          <aside className="h-fit space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="space-y-1.5">
              <SkeletonBlock className="h-7 w-32" />
              <SkeletonBlock className="h-4 w-56" />
            </div>
            <AlertCardSkeleton />
            <AlertCardSkeleton />
            <SkeletonButton fullWidth />
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

export function DirectoryPageSkeleton() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-64" />
          <SkeletonBlock className="h-5 w-96 max-w-full" />
        </div>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <SkeletonBlock className="h-[42px] w-full rounded-lg md:max-w-sm" />
          <div className="flex gap-2">
            <SkeletonBadge width="w-14" height="h-8" />
            <SkeletonBadge width="w-28" height="h-8" />
            <SkeletonBadge width="w-28" height="h-8" />
          </div>
        </div>
        <DataTableSkeleton columns={5} rows={8} label="Loading water bodies directory" />
      </div>
    </AppShell>
  );
}

export function AlertsPageSkeleton() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 md:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <SkeletonBlock className="h-9 w-40" />
            <SkeletonBlock className="h-5 w-72 max-w-full" />
          </div>
          <SkeletonButton width="w-40" />
        </div>
        <div className="flex gap-2">
          <SkeletonBadge width="w-14" height="h-8" />
          <SkeletonBadge width="w-24" height="h-8" />
          <SkeletonBadge width="w-20" height="h-8" />
        </div>
        <div className="space-y-4">
          <AlertCardSkeleton />
          <AlertCardSkeleton />
          <ComplianceAndRemediationSkeleton rows={3} />
          <div className="rounded-lg border border-border-default bg-bg-surface">
            <ListRowSkeleton />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export function AnalyticsPageSkeleton() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <SkeletonBlock className="h-9 w-64" />
            <SkeletonBlock className="h-5 w-96 max-w-full" />
          </div>
          <SkeletonButton width="w-32" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <SkeletonBadge width="w-20" height="h-8" />
            <SkeletonBadge width="w-16" height="h-8" />
            <SkeletonBadge width="w-20" height="h-8" />
          </div>
          <div className="flex gap-2">
            <SkeletonBadge width="w-28" height="h-8" />
            <SkeletonBadge width="w-24" height="h-8" />
          </div>
        </div>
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
                <div className="space-y-1.5 rounded-lg border border-border-default/60 bg-bg-page p-3">
                  <SkeletonBlock className="h-3 w-12" />
                  <SkeletonBlock className="h-6 w-16" />
                </div>
                <div className="space-y-1.5 rounded-lg border border-border-default/60 bg-bg-page p-3">
                  <SkeletonBlock className="h-3 w-14" />
                  <SkeletonBlock className="h-6 w-16" />
                </div>
                <div className="space-y-1.5 rounded-lg border border-border-default/60 bg-bg-page p-3">
                  <SkeletonBlock className="h-3 w-12" />
                  <SkeletonBlock className="h-6 w-16" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

export function SatelliteViewerSkeleton() {
  return (
    <SkeletonRegion
      label="Loading Sentinel-2 satellite imagery"
      className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start"
    >
      <div className="min-w-0 space-y-4">
        <div className="space-y-4 rounded-xl border border-border-default bg-map-land p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SkeletonBadge width="w-36" />
              <SkeletonBlock className="h-4 w-28" />
            </div>
            <SkeletonBlock className="h-3.5 w-32" />
          </div>
          <SkeletonBlock className="aspect-[16/10] w-full rounded-lg" />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default/70 pt-3">
            <div className="flex flex-wrap gap-3">
              <SkeletonBlock className="h-3.5 w-32" />
              <SkeletonBlock className="h-3.5 w-24" />
              <SkeletonBlock className="h-3.5 w-20" />
            </div>
            <div className="flex gap-1.5">
              <SkeletonButton size="sm" width="w-16" />
              <SkeletonButton size="sm" width="w-16" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <SkeletonBadge width="w-24" height="h-8" />
            <SkeletonBadge width="w-24" height="h-8" />
            <SkeletonBadge width="w-24" height="h-8" />
          </div>
        </div>
        <div className="space-y-2 rounded-lg border border-border-default bg-bg-surface p-4">
          <SkeletonBlock className="h-3.5 w-60" />
          <SkeletonBlock className="h-2.5 w-full rounded" />
          <div className="flex justify-between">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-3 w-32" />
          </div>
        </div>
      </div>

      <aside className="overflow-hidden rounded-xl border border-border-default bg-bg-surface">
        <div className="space-y-3 border-b border-border-default p-4">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-3.5 w-12" />
          </div>
          <SkeletonBlock className="h-9 w-full rounded-lg" />
          <div className="flex gap-1.5">
            <SkeletonBadge width="w-12" height="h-7" />
            <SkeletonBadge width="w-18" height="h-7" />
            <SkeletonBadge width="w-16" height="h-7" />
          </div>
        </div>
        <div className="divide-y divide-border-default">
          {Array.from({ length: 7 }).map((_, idx) => (
            <ListRowSkeleton key={idx} />
          ))}
        </div>
      </aside>
    </SkeletonRegion>
  );
}

export function SatellitePageSkeleton() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <SkeletonBlock className="h-9 w-52" />
            <SkeletonBlock className="h-5 w-80 max-w-full" />
          </div>
          <div className="flex flex-wrap gap-2">
            <SkeletonBadge width="w-16" height="h-8" />
            <SkeletonBadge width="w-32" height="h-8" />
            <SkeletonBadge width="w-36" height="h-8" />
            <SkeletonBadge width="w-24" height="h-8" />
          </div>
        </div>
        <SatelliteViewerSkeleton />
      </div>
    </AppShell>
  );
}

export function WaterBodyDetailSkeleton() {
  return (
    <AppShell>
      <SkeletonRegion
        label="Loading water body details"
        className="mx-auto max-w-[1280px] space-y-10 px-4 py-8 md:px-6 xl:px-20"
      >
        <SkeletonBlock className="h-4 w-52" />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-10 w-64" />
            <SkeletonBlock className="h-4 w-44" />
            <div className="flex flex-wrap gap-2">
              <SkeletonBadge width="w-16" />
              <SkeletonBadge width="w-20" />
              <SkeletonBadge width="w-20" />
              <SkeletonBadge width="w-24" />
            </div>
            <SkeletonBlock className="h-3.5 w-48" />
          </div>
          <div className="flex flex-wrap gap-2">
            <SkeletonButton width="w-24" />
            <SkeletonButton width="w-32" />
            <SkeletonButton width="w-36" />
          </div>
        </div>

        <section className="space-y-4">
          <SkeletonBlock className="h-7 w-40" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ReadingCardSkeleton />
            <ReadingCardSkeleton />
            <ReadingCardSkeleton />
            <ReadingCardSkeleton />
          </div>
          <AlertCardSkeleton />
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ChartCardSkeleton />
          </div>
          <div className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
            <div className="flex justify-between">
              <SkeletonBlock className="h-5 w-40" />
              <SkeletonBlock className="h-4 w-20" />
            </div>
            <SkeletonBlock className="h-28 w-full rounded-lg" />
            <SkeletonText lines={3} />
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-2">
            <SkeletonBlock className="h-6 w-36" />
            <ListRowSkeleton showTrailing={false} />
            <ListRowSkeleton showTrailing={false} />
            <ListRowSkeleton showTrailing={false} />
          </div>
          <div className="space-y-4">
            <SkeletonBlock className="h-6 w-32" />
            <ReportCardSkeleton />
          </div>
        </section>
      </SkeletonRegion>
    </AppShell>
  );
}

export function ReportsListSkeleton() {
  return (
    <AppShell>
      <SkeletonRegion
        label="Loading reports archive"
        className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20"
      >
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-52" />
          <SkeletonText lines={2} className="max-w-xl" />
        </div>
        <div className="space-y-4 rounded-xl border border-border-default bg-bg-surface p-6">
          <div className="flex items-start gap-3">
            <SkeletonBlock className="h-10 w-10 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <SkeletonBlock className="h-5 w-72 max-w-full" />
              <SkeletonBlock className="h-4 w-96 max-w-full" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
            <SkeletonBlock className="h-[42px] w-full rounded-lg" />
            <SkeletonBlock className="h-[42px] w-full rounded-lg" />
            <SkeletonButton width="w-36" />
          </div>
        </div>
        <div className="space-y-4">
          <SkeletonBlock className="h-6 w-56" />
          <div className="grid gap-6 md:grid-cols-2">
            <ReportCardSkeleton />
            <ReportCardSkeleton />
            <ReportCardSkeleton />
            <ReportCardSkeleton />
          </div>
        </div>
      </SkeletonRegion>
    </AppShell>
  );
}

export function ReportDetailSkeleton() {
  return (
    <AppShell>
      <SkeletonRegion
        label="Loading report"
        className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20"
      >
        <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:gap-12">
          <aside className="space-y-4">
            <SkeletonBlock className="h-4 w-44" />
            <div className="space-y-3 rounded-lg border border-border-default bg-bg-surface p-6">
              <SkeletonBlock className="h-5 w-24" />
              <SkeletonText lines={4} />
            </div>
            <SkeletonButton fullWidth />
          </aside>
          <article className="space-y-8 rounded-lg border border-border-default bg-bg-surface p-6 md:p-8">
            <div className="space-y-3">
              <SkeletonBlock className="h-8 w-3/4" />
              <SkeletonBlock className="h-4 w-56" />
              <SkeletonBlock className="h-4 w-64" />
              <SkeletonText lines={4} lineHeight="h-4" className="pt-2" />
            </div>
            <div className="space-y-4 border-t border-border-default pt-6">
              <SkeletonBlock className="h-6 w-44" />
              <div className="grid gap-4 sm:grid-cols-3">
                <ReadingCardSkeleton />
                <ReadingCardSkeleton />
                <ReadingCardSkeleton />
              </div>
              <ChartCardSkeleton />
            </div>
          </article>
        </div>
      </SkeletonRegion>
    </AppShell>
  );
}

export function SensorsPageSkeleton() {
  return (
    <AppShell>
      <SkeletonRegion
        label="Loading sensor network status"
        className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20"
      >
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-60" />
          <SkeletonBlock className="h-5 w-96 max-w-full" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <ESP32NodeCardSkeleton />
          <ESP32NodeCardSkeleton />
          <ESP32NodeCardSkeleton />
          <ESP32NodeCardSkeleton />
        </div>
      </SkeletonRegion>
    </AppShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Auth, Settings & Field Page Skeletons                                      */
/* -------------------------------------------------------------------------- */

export function AccountPageSkeleton() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[640px] px-4 py-8 md:px-6">
        <AuthCardSkeleton fields={2} />
      </div>
    </AppShell>
  );
}

export function AuthCompactPageSkeleton() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[520px] space-y-6 px-4 py-10 md:px-6 md:py-16">
        <SkeletonBlock className="h-4 w-32" />
        <AuthCardSkeleton fields={1} />
      </div>
    </AppShell>
  );
}

export function SettingsPageSkeleton() {
  return (
    <AppShell>
      <SkeletonRegion
        label="Loading notification settings"
        className="mx-auto max-w-[720px] space-y-6 px-4 py-8 md:px-6"
      >
        <div className="space-y-2">
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="h-9 w-56" />
          <SkeletonBlock className="h-4 w-80 max-w-full" />
        </div>
        <div className="space-y-6 rounded-lg border border-border-default bg-bg-surface p-6">
          <div className="space-y-3">
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="h-5 w-48" />
          </div>
          <div className="space-y-3 border-t border-border-default pt-5">
            <SkeletonBlock className="h-5 w-36" />
            <SkeletonBlock className="h-5 w-36" />
            <SkeletonBlock className="h-5 w-32" />
          </div>
          <div className="space-y-3 border-t border-border-default pt-5">
            <SkeletonBlock className="h-5 w-44" />
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4">
                <SkeletonBlock className="h-4 w-48" />
                <SkeletonBadge width="w-11" height="h-6" />
              </div>
            ))}
          </div>
          <SkeletonButton width="w-40" />
        </div>
      </SkeletonRegion>
    </AppShell>
  );
}

export function ReportIssuePageSkeleton() {
  return (
    <AppShell>
      <SkeletonRegion
        label="Loading observation form"
        className="mx-auto max-w-[720px] space-y-6 px-4 py-8 md:px-6"
      >
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-72 max-w-full" />
          <SkeletonBlock className="h-4 w-80 max-w-full" />
        </div>
        <div className="space-y-5 rounded-lg border border-border-default bg-bg-surface p-6">
          <div className="space-y-1.5">
            <SkeletonBlock className="h-3.5 w-36" />
            <SkeletonBlock className="h-[42px] w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-3.5 w-20" />
            <div className="flex flex-wrap gap-2">
              <SkeletonBadge width="w-24" height="h-8" />
              <SkeletonBadge width="w-28" height="h-8" />
              <SkeletonBadge width="w-20" height="h-8" />
              <SkeletonBadge width="w-28" height="h-8" />
            </div>
          </div>
          <SkeletonBlock className="h-28 w-full rounded-lg" />
          <SkeletonBlock className="h-24 w-full rounded-lg" />
          <SkeletonButton fullWidth />
        </div>
      </SkeletonRegion>
    </AppShell>
  );
}

export function TechnicianPageSkeleton() {
  return (
    <AppShell>
      <SkeletonRegion
        label="Loading technician field console"
        className="mx-auto max-w-[960px] space-y-6 px-4 py-8 md:px-6"
      >
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-64" />
          <SkeletonBlock className="h-4 w-80 max-w-full" />
        </div>
        <div className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
          <SkeletonBlock className="h-3.5 w-40" />
          <SkeletonBlock className="h-[42px] w-full rounded-lg" />
          <SkeletonButton fullWidth />
        </div>
        <ESP32NodeCardSkeleton />
        <SkeletonButton fullWidth />
        <div className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
          <SkeletonBlock className="h-6 w-48" />
          <div className="grid grid-cols-2 gap-3">
            <SkeletonBlock className="h-[42px] w-full rounded-lg" />
            <SkeletonBlock className="h-[42px] w-full rounded-lg" />
          </div>
          <div className="flex flex-wrap gap-2">
            <SkeletonBadge width="w-28" height="h-8" />
            <SkeletonBadge width="w-28" height="h-8" />
            <SkeletonBadge width="w-28" height="h-8" />
          </div>
          <SkeletonBlock className="h-[42px] w-full rounded-lg" />
          <SkeletonButton fullWidth />
        </div>
      </SkeletonRegion>
    </AppShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Admin Page Skeletons                                                       */
/* -------------------------------------------------------------------------- */

export function AdminOverviewSkeleton() {
  return (
    <AppShell>
      <AdminNav />
      <SkeletonRegion
        label="Loading admin overview"
        className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20"
      >
        <SkeletonBlock className="h-9 w-48" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-2 rounded-lg border border-border-default bg-bg-surface p-6">
            <SkeletonBlock className="h-6 w-64" />
            <ListRowSkeleton />
            <ListRowSkeleton />
            <ListRowSkeleton />
            <ListRowSkeleton />
          </div>
          <div className="space-y-4">
            <AlertCardSkeleton />
            <AlertCardSkeleton />
          </div>
        </div>
        <div className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-6 w-72 max-w-full" />
            <SkeletonBlock className="h-3.5 w-24" />
          </div>
          <WaterMapSkeleton className="h-[400px] md:h-[440px]" showLegend />
        </div>
      </SkeletonRegion>
    </AppShell>
  );
}

export function AdminTablePageSkeleton({
  columns = 5,
  rows = 8,
  showActionButton = false,
}: {
  columns?: number;
  rows?: number;
  showActionButton?: boolean;
}) {
  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBlock className="h-9 w-56" />
            <SkeletonBlock className="h-4 w-80 max-w-full" />
          </div>
          {showActionButton && <SkeletonButton width="w-40" />}
        </div>
        <DataTableSkeleton columns={columns} rows={rows} />
      </div>
    </AppShell>
  );
}

export function AdminSplitPageSkeleton({
  showKpis = false,
  showMedia = false,
}: {
  showKpis?: boolean;
  showMedia?: boolean;
}) {
  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-56" />
          <SkeletonBlock className="h-4 w-72 max-w-full" />
        </div>
        {showKpis && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <SkeletonBadge width="w-16" height="h-8" />
              <SkeletonBadge width="w-20" height="h-8" />
              <SkeletonBadge width="w-20" height="h-8" />
            </div>
            <DataTableSkeleton columns={4} rows={6} />
          </div>
          <InspectorDrawerSkeleton showMedia={showMedia} actions={3} />
        </div>
      </div>
    </AppShell>
  );
}

export function AdminAnalyticsPageSkeleton() {
  return (
    <AppShell>
      <AdminNav />
      <SkeletonRegion
        label="Loading website analytics"
        className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <SkeletonBlock className="h-9 w-64" />
            <SkeletonBlock className="h-4 w-96 max-w-full" />
          </div>
          <SkeletonButton width="w-32" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <ChartCardSkeleton showTitle={false} />
          <div className="space-y-5 rounded-lg border border-border-default bg-bg-surface p-6">
            <SkeletonBlock className="h-5 w-44" />
            <SkeletonText lines={4} />
            <div className="border-t border-border-default pt-4 space-y-3">
              <SkeletonBlock className="h-5 w-32" />
              <SkeletonText lines={4} />
            </div>
          </div>
        </div>
        <DataTableSkeleton columns={5} rows={6} label="Loading top routes" />
      </SkeletonRegion>
    </AppShell>
  );
}

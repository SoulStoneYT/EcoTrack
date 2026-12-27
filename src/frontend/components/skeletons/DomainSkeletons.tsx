import * as React from "react";
import {
  SkeletonBadge,
  SkeletonBlock,
  SkeletonButton,
  SkeletonRegion,
  SkeletonText,
} from "./SkeletonPrimitives";

export function StatCardSkeleton() {
  return (
    <div className="rounded-lg border border-border-default bg-bg-surface p-4 md:p-6">
      <SkeletonBlock className="h-8 w-20 md:h-9 md:w-24" />
      <SkeletonBlock className="mt-2 h-3.5 w-28 md:h-4 md:w-32" />
    </div>
  );
}

export function LakeCardSkeleton({ variant = "default" }: { variant?: "default" | "elevated" }) {
  const surface =
    variant === "elevated"
      ? "bg-bg-surface shadow-md border border-transparent"
      : "bg-bg-surface border border-border-default";
  return (
    <div className={`flex h-full flex-col overflow-hidden rounded-lg ${surface}`}>
      <div className="space-y-2 border-b border-border-default bg-bg-subtle/40 px-6 py-4">
        <div className="flex items-center justify-between gap-2">
          <SkeletonBlock className="h-3.5 w-16" />
          <SkeletonBlock className="h-3.5 w-14" />
        </div>
        <SkeletonBlock className="h-1.5 w-full rounded-full" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="space-y-1.5">
          <SkeletonBlock className="h-5 w-3/4" />
          <SkeletonBlock className="h-4 w-1/2" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SkeletonBadge width="w-16" />
          <SkeletonBadge width="w-18" />
          <SkeletonBadge width="w-24" />
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <SkeletonBadge width="w-20" height="h-5" />
          <SkeletonBlock className="h-3.5 w-24" />
        </div>
      </div>
    </div>
  );
}

export function ReadingCardSkeleton() {
  return (
    <div className="rounded-lg border border-border-default bg-bg-surface p-4">
      <SkeletonBlock className="h-3.5 w-16" />
      <div className="mt-2 flex items-baseline gap-2">
        <SkeletonBlock className="h-8 w-20" />
        <SkeletonBlock className="h-4 w-10" />
      </div>
      <SkeletonBlock className="mt-2.5 h-3 w-24" />
      <SkeletonBlock className="mt-1.5 h-3 w-16" />
    </div>
  );
}

export function AlertCardSkeleton() {
  return (
    <div className="space-y-2.5 rounded-lg border border-border-default bg-bg-surface p-6">
      <SkeletonBlock className="h-3 w-36" />
      <SkeletonBlock className="h-4 w-3/4" />
      <SkeletonText lines={2} lineHeight="h-3.5" />
      <SkeletonBlock className="h-3.5 w-44" />
      <SkeletonBlock className="h-3 w-40" />
    </div>
  );
}

export function ReportCardSkeleton() {
  return (
    <div className="space-y-3 rounded-lg border border-border-default bg-bg-surface p-6">
      <SkeletonBlock className="h-3.5 w-24" />
      <SkeletonBlock className="h-6 w-4/5" />
      <SkeletonText lines={2} lineHeight="h-3.5" />
      <SkeletonBlock className="h-3.5 w-52" />
      <SkeletonBlock className="h-4 w-24" />
    </div>
  );
}

export function ESP32NodeCardSkeleton() {
  return (
    <div className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
      <div className="flex items-center justify-between gap-2">
        <SkeletonBlock className="h-5 w-40" />
        <SkeletonBadge width="w-16" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="space-y-2 rounded-lg border border-border-default/60 bg-bg-page p-3">
            <SkeletonBlock className="h-3 w-10" />
            <SkeletonBlock className="h-4 w-16" />
          </div>
        ))}
      </div>
      <SkeletonBlock className="h-3.5 w-3/4" />
    </div>
  );
}

export function ListRowSkeleton({ showTrailing = true }: { showTrailing?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border-default px-4 py-3.5 last:border-b-0">
      <div className="min-w-0 flex-1 space-y-1.5">
        <SkeletonBlock className="h-4 w-2/3" />
        <SkeletonBlock className="h-3 w-1/2" />
      </div>
      {showTrailing && <SkeletonBadge width="w-16" className="shrink-0" />}
    </div>
  );
}

export function DataTableSkeleton({
  columns = 4,
  rows = 6,
  label = "Loading table data",
}: {
  columns?: number;
  rows?: number;
  label?: string;
}) {
  const colWidths = ["w-3/4", "w-2/3", "w-20", "w-28", "w-24"];
  return (
    <SkeletonRegion label={label}>
      {/* Mobile stacked card skeletons (<640px) */}
      <div className="space-y-3 sm:hidden">
        {Array.from({ length: Math.min(rows, 5) }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="space-y-2.5 rounded-lg border border-border-default bg-bg-surface p-4"
          >
            {Array.from({ length: columns }).map((_, cIdx) => (
              <div key={cIdx} className="flex items-center justify-between gap-4">
                <SkeletonBlock className="h-3 w-20 shrink-0" />
                <SkeletonBlock className={`h-3.5 ${cIdx === 0 ? "w-32" : "w-24"}`} />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Tablet+ table skeleton */}
      <div className="hidden w-full overflow-hidden rounded-lg border border-border-default bg-bg-surface sm:block">
        <div className="grid gap-4 border-b border-border-default bg-bg-subtle/60 px-4 py-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }).map((_, cIdx) => (
            <SkeletonBlock key={cIdx} className="h-3 w-20" />
          ))}
        </div>
        <div className="divide-y divide-border-default">
          {Array.from({ length: rows }).map((_, rIdx) => (
            <div
              key={rIdx}
              className="grid items-center gap-4 px-4 py-3.5"
              style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: columns }).map((_, cIdx) => (
                <div key={cIdx}>
                  {cIdx === columns - 2 && columns >= 4 ? (
                    <SkeletonBadge width="w-18" height="h-5" />
                  ) : (
                    <SkeletonBlock
                      className={`h-4 ${colWidths[(cIdx + rIdx) % colWidths.length]}`}
                    />
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function WaterMapSkeleton({
  className = "h-[380px] md:h-[440px]",
  showLegend = false,
}: {
  className?: string;
  showLegend?: boolean;
}) {
  return (
    <SkeletonRegion
      label="Loading interactive GIS map"
      className={`flex flex-col overflow-hidden rounded-lg border border-border-default bg-bg-surface ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-bg-surface px-3 py-2">
        <div className="flex items-center gap-1.5">
          <SkeletonBadge width="w-14" height="h-8" />
          <SkeletonBadge width="w-20" height="h-8" />
          <SkeletonBadge width="w-20" height="h-8" />
        </div>
        <SkeletonBlock className="hidden h-3.5 w-28 sm:block" />
      </div>

      <div className="relative flex flex-1 min-h-[220px] items-center justify-center overflow-hidden bg-map-land p-6">
        <SkeletonBlock className="absolute inset-0 rounded-none opacity-65" />
        <div className="relative flex flex-col items-center gap-2 rounded-lg border border-border-default bg-bg-surface/90 px-4 py-2.5 shadow-sm">
          <SkeletonBlock className="h-3.5 w-32" />
          <SkeletonBlock className="h-2.5 w-20" />
        </div>
      </div>

      {showLegend && (
        <div className="flex items-center justify-between gap-4 border-t border-border-default bg-bg-surface px-3 py-2">
          <SkeletonBlock className="h-3.5 w-32" />
          <SkeletonBlock className="h-2 w-48 rounded-full" />
        </div>
      )}
    </SkeletonRegion>
  );
}

export function ChartPlotSkeleton({ heightClass = "h-64" }: { heightClass?: string }) {
  const barHeights = ["h-1/3", "h-1/2", "h-2/5", "h-3/5", "h-1/2", "h-4/5", "h-3/5", "h-2/3"];
  return (
    <div
      className={`flex ${heightClass} w-full flex-col justify-end gap-2 rounded-lg border border-border-default/70 bg-bg-page p-4`}
      aria-hidden="true"
    >
      <div className="flex flex-1 items-end justify-between gap-2 border-b border-border-default pb-2">
        {barHeights.map((h, idx) => (
          <SkeletonBlock key={idx} className={`${h} w-full rounded-t-md opacity-80`} />
        ))}
      </div>
      <div className="flex justify-between gap-2">
        {Array.from({ length: 5 }).map((_, idx) => (
          <SkeletonBlock key={idx} className="h-2.5 w-10" />
        ))}
      </div>
    </div>
  );
}

export function ChartCardSkeleton({ showTitle = true }: { showTitle?: boolean }) {
  return (
    <SkeletonRegion
      label="Loading trend chart"
      className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {showTitle && <SkeletonBlock className="h-5 w-28" />}
          <SkeletonBlock className="h-3.5 w-20" />
        </div>
        <SkeletonButton size="sm" width="w-16" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <SkeletonBadge width="w-14" height="h-8" />
          <SkeletonBadge width="w-20" height="h-8" />
          <SkeletonBadge width="w-16" height="h-8" />
        </div>
        <SkeletonBlock className="hidden h-3 w-44 sm:block" />
      </div>

      <ChartPlotSkeleton heightClass="h-64" />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="space-y-1.5 rounded-lg border border-border-default/60 bg-bg-page px-3 py-2">
            <SkeletonBlock className="h-3 w-12" />
            <SkeletonBlock className="h-4 w-16" />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        {Array.from({ length: 5 }).map((_, idx) => (
          <SkeletonBlock key={idx} className="h-8 w-12 rounded" />
        ))}
      </div>
    </SkeletonRegion>
  );
}

export function ComparisonChartSkeleton() {
  return (
    <SkeletonRegion
      label="Loading comparison chart"
      className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <SkeletonBlock className="h-6 w-72 max-w-full" />
          <SkeletonBlock className="h-3.5 w-52" />
        </div>
        <div className="flex gap-2">
          <SkeletonBadge width="w-14" height="h-8" />
          <SkeletonBadge width="w-20" height="h-8" />
          <SkeletonBadge width="w-16" height="h-8" />
        </div>
      </div>
      <ChartPlotSkeleton heightClass="h-80" />
      <div className="flex gap-2">
        <SkeletonBadge width="w-14" height="h-8" />
        <SkeletonBadge width="w-14" height="h-8" />
        <SkeletonBadge width="w-14" height="h-8" />
      </div>
    </SkeletonRegion>
  );
}

export function ComplianceAndRemediationSkeleton({
  rows = 3,
}: {
  rows?: number;
}) {
  return (
    <div className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
      <div className="space-y-1.5">
        <SkeletonBlock className="h-3 w-36" />
        <SkeletonBlock className="h-5 w-56" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="space-y-2 rounded-lg border border-border-default bg-bg-page p-3.5"
          >
            <SkeletonBlock className="h-4 w-4/5" />
            <div className="flex gap-2">
              <SkeletonBadge width="w-20" height="h-5" />
              <SkeletonBlock className="h-5 w-16 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InspectorDrawerSkeleton({
  showMedia = false,
  actions = 2,
}: {
  showMedia?: boolean;
  actions?: number;
}) {
  return (
    <SkeletonRegion
      label="Loading item details"
      className="h-fit space-y-5 rounded-lg border border-border-default bg-bg-surface p-6"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <SkeletonBlock className="h-6 w-40" />
          <SkeletonBadge width="w-16" />
        </div>
        <SkeletonBlock className="h-3.5 w-3/4" />
      </div>

      <SkeletonText lines={3} />

      {showMedia && <SkeletonBlock className="h-44 w-full rounded-lg" />}

      <div className="space-y-3 border-t border-border-default pt-4">
        <SkeletonBlock className="h-4 w-32" />
        <div className="grid grid-cols-2 gap-3">
          <SkeletonBlock className="h-10 w-full rounded-lg" />
          <SkeletonBlock className="h-10 w-full rounded-lg" />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: actions }).map((_, idx) => (
            <SkeletonButton key={idx} size="sm" width="w-24" />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function AuthCardSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <SkeletonRegion
      label="Loading account view"
      className="space-y-5 rounded-xl border border-border-default bg-bg-surface p-6 shadow-md md:p-8"
    >
      <div className="space-y-2">
        <SkeletonBlock className="h-7 w-40" />
        <SkeletonBlock className="h-4 w-4/5" />
      </div>
      <div className="flex gap-2 border-b border-border-default pb-2">
        <SkeletonBlock className="h-8 w-24 rounded-md" />
        <SkeletonBlock className="h-8 w-28 rounded-md" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: fields }).map((_, idx) => (
          <div key={idx} className="space-y-1.5">
            <SkeletonBlock className="h-3.5 w-24" />
            <SkeletonBlock className="h-[42px] w-full rounded-lg" />
          </div>
        ))}
        <SkeletonButton fullWidth />
      </div>
    </SkeletonRegion>
  );
}

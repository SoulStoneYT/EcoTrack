import * as React from "react";
import { Loader2 } from "lucide-react";

/**
 * Base shimmer bone matching EcoTrack surface tokens and respecting reduced motion.
 */
export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded ${className}`}
    />
  );
}

/**
 * Accessible live region wrapper around a skeleton placeholder section.
 */
export function SkeletonRegion({
  label = "Loading content",
  className = "",
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={className}
    >
      {children}
      <span className="sr-only">{label}...</span>
    </div>
  );
}

/**
 * Multi-line text placeholder with natural staggered trailing widths.
 */
export function SkeletonText({
  lines = 2,
  lineHeight = "h-3.5",
  className = "",
}: {
  lines?: number;
  lineHeight?: string;
  className?: string;
}) {
  const widths = ["w-full", "w-11/12", "w-4/5", "w-2/3", "w-3/4"];
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, idx) => (
        <SkeletonBlock
          key={idx}
          className={`${lineHeight} ${
            idx === lines - 1 && lines > 1
              ? widths[(idx + 2) % widths.length]
              : widths[idx % 2]
          }`}
        />
      ))}
    </div>
  );
}

/**
 * Pill placeholder matching StatusBadge, WQIBadge, and FilterChip dimensions.
 */
export function SkeletonBadge({
  width = "w-20",
  height = "h-6",
  className = "",
}: {
  width?: string;
  height?: string;
  className?: string;
}) {
  return (
    <SkeletonBlock className={`${height} ${width} rounded-full ${className}`} />
  );
}

/**
 * Button placeholder matching EcoTrack Button sizes (`sm`, `md`, `lg`).
 */
export function SkeletonButton({
  size = "md",
  width = "w-32",
  fullWidth = false,
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  width?: string;
  fullWidth?: boolean;
  className?: string;
}) {
  const h = size === "sm" ? "h-8" : size === "lg" ? "h-12" : "h-[42px]";
  return (
    <SkeletonBlock
      className={`${h} ${fullWidth ? "w-full" : width} rounded-lg ${className}`}
    />
  );
}

/**
 * Non-destructive overlay shown over already-loaded data during refetches
 * (range switches, search filters, satellite image swaps).
 */
export function RefetchOverlay({
  active,
  label = "Updating...",
  children,
  className = "",
}: {
  active: boolean;
  label?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`} aria-busy={active || undefined}>
      <div
        className={
          active
            ? "opacity-60 transition-opacity duration-150"
            : "transition-opacity duration-150"
        }
      >
        {children}
      </div>
      {active && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-border-default bg-bg-surface/95 px-2.5 py-1 text-[11px] font-medium text-text-secondary shadow-sm backdrop-blur-xs"
        >
          <Loader2 className="h-3 w-3 animate-spin text-text-link" aria-hidden />
          <span>{label}</span>
        </div>
      )}
    </div>
  );
}

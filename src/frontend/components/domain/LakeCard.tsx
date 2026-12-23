import * as React from "react";
import Link from "next/link";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";
import { FreshnessChip, SourceTag } from "@/frontend/components/ui/Chips";
import { WQIBadge } from "@/frontend/components/domain/WQIBadge";

export interface LakeCardProps {
  waterBody: WaterBody;
  variant?: "default" | "elevated";
  href?: string;
}

export function LakeCard({
  waterBody,
  variant = "default",
  href,
}: LakeCardProps) {
  const targetHref = href ?? `/water-bodies/${waterBody.slug}`;
  const surfaceClasses =
    variant === "elevated"
      ? "bg-bg-surface shadow-md border border-transparent"
      : "bg-bg-surface border border-border-default hover:border-border-strong";

  return (
    <Link
      href={targetHref}
      className={`group block overflow-hidden rounded-lg transition-all ${surfaceClasses}`}
    >
      {/* Map thumbnail area */}
      <div
        className="relative h-28 w-full bg-map-water/70"
        aria-hidden
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-14 w-28 rounded-full bg-map-water shadow-inner" />
        </div>
      </div>

      <div className="space-y-3 border-t border-border-default bg-bg-surface p-6">
        <div>
          <h3 className="font-display text-lg font-semibold text-text-primary group-hover:text-text-link transition-colors">
            {waterBody.name}
          </h3>
          <p className="text-sm text-text-secondary">{waterBody.location}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={waterBody.status} />
          <WQIBadge score={waterBody.wqi} />
          <SourceTag>{waterBody.sourceType}</SourceTag>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
          <FreshnessChip freshness={waterBody.freshness} />
          {waterBody.readings[0] ? (
            <span className="font-mono font-medium text-text-primary">
              {waterBody.readings[0].parameter}: {waterBody.readings[0].value} {waterBody.readings[0].unit}
            </span>
          ) : (
            <span className="font-mono font-medium text-text-primary">
              Extent: {waterBody.satellite.waterExtentHa}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

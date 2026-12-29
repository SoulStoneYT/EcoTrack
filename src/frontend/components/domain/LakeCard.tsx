"use client";

import * as React from "react";
import Link from "next/link";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";
import { FreshnessChip, SourceTag } from "@/frontend/components/ui/Chips";
import { WQIBadge } from "@/frontend/components/domain/WQIBadge";
import { DataModeBadge } from "@/frontend/components/domain/DataModeBadge";
import { useI18n } from "@/i18n";

export interface LakeCardProps {
  waterBody: WaterBody;
  variant?: "default" | "elevated";
  href?: string;
  headingAs?: "h2" | "h3";
}

export function LakeCard({
  waterBody,
  variant = "default",
  href,
  headingAs = "h3",
}: LakeCardProps) {
  const { t, tEnum } = useI18n();
  const Heading = headingAs;
  const targetHref = href ?? `/water-bodies/${waterBody.slug}`;
  const surfaceClasses =
    variant === "elevated"
      ? "bg-bg-surface shadow-md border border-transparent"
      : "bg-bg-surface border border-border-default hover:border-border-strong";

  const clampedWqi = Math.max(0, Math.min(100, waterBody.wqi));
  const barColor =
    waterBody.status === "good"
      ? "bg-status-good-fg"
      : waterBody.status === "warning"
        ? "bg-status-warning-fg"
        : waterBody.status === "critical"
          ? "bg-status-critical-fg"
          : "bg-status-nodata-fg";

  const hasValidWqi = waterBody.wqi > 0 && waterBody.status !== "nodata";
  const extentLabel =
    waterBody.satellite.waterExtentHa &&
    waterBody.satellite.waterExtentHa !== "0 ha" &&
    waterBody.satellite.waterExtentHa !== "Pending"
      ? waterBody.satellite.waterExtentHa
      : "—";

  return (
    <Link
      href={targetHref}
      className={`group flex h-full flex-col overflow-hidden rounded-lg transition-all ${surfaceClasses}`}
    >
      {/* Compact water body summary band */}
      <div className="space-y-2 border-b border-border-default bg-bg-subtle/60 px-6 py-4">
        <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
          <span className="font-medium text-text-primary">{tEnum("waterType", waterBody.type)}</span>
          <span className="font-mono">{extentLabel}</span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-border-default"
          aria-hidden
        >
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${hasValidWqi ? clampedWqi : 0}%` }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 bg-bg-surface p-6">
        <div className="min-w-0">
          <Heading className="font-display text-lg font-semibold text-text-primary group-hover:text-text-link transition-colors">
            {waterBody.name}
          </Heading>
          <p className="text-sm text-text-secondary">{waterBody.location}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={waterBody.status} />
          {hasValidWqi && <WQIBadge score={waterBody.wqi} />}
          <SourceTag>{waterBody.sourceType}</SourceTag>
          <DataModeBadge mode={waterBody.dataMode} compact />
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pt-1 text-xs text-text-secondary">
          <FreshnessChip freshness={waterBody.freshness} />
          {waterBody.readings[0] ? (
            <span className="font-mono font-medium text-text-primary break-words">
              {tEnum("parameter", waterBody.readings[0].parameter)}: {waterBody.readings[0].value}{" "}
              {waterBody.readings[0].unit}
            </span>
          ) : extentLabel !== "—" ? (
            <span className="font-mono font-medium text-text-primary break-words">
              {t("common.extent")}: {extentLabel}
            </span>
          ) : (
            <span className="font-mono text-text-secondary">
              {t("common.extent")}: —
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

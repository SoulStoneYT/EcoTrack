"use client";

import * as React from "react";
import { useI18n } from "@/i18n";

export interface WQIBadgeProps {
  score: number;
  showLabel?: boolean;
  className?: string;
}

/**
 * Maps a numeric Water Quality Index (0-100) to its severity tier and theme token classes.
 */
export function getWqiLevel(score: number) {
  if (score >= 75) {
    return {
      key: "good" as const,
      label: "Good",
      pillClasses: "bg-status-good-bg text-status-good-fg",
      dotClass: "bg-brand-accent",
    };
  }
  if (score >= 50) {
    return {
      key: "moderate" as const,
      label: "Moderate",
      pillClasses: "bg-status-warning-bg text-status-warning-fg",
      dotClass: "bg-status-warning-fg",
    };
  }
  if (score >= 25) {
    return {
      key: "poor" as const,
      label: "Poor",
      pillClasses: "bg-status-warning-bg text-status-warning-fg",
      dotClass: "bg-status-warning-fg",
    };
  }
  return {
    key: "critical" as const,
    label: "Critical",
    pillClasses: "bg-status-critical-bg text-status-critical-fg",
    dotClass: "bg-status-critical-fg",
  };
}

export function WQIBadge({
  score,
  showLabel = false,
  className = "",
}: WQIBadgeProps) {
  const { t, tEnum } = useI18n();
  const { key, pillClasses, dotClass } = getWqiLevel(score);
  const translatedLabel = tEnum("wqi", key);

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-xs font-bold leading-[1.4]",
        pillClasses,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      title={t("enums.wqi.tooltip", { score, label: translatedLabel })}
    >
      <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} aria-hidden />
      <span>
        WQI {score}/100{showLabel ? ` · ${translatedLabel}` : ""}
      </span>
    </span>
  );
}

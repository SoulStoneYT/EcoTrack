import * as React from "react";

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
      label: "Good",
      pillClasses: "bg-status-good-bg text-status-good-fg",
      dotClass: "bg-brand-accent",
    };
  }
  if (score >= 50) {
    return {
      label: "Moderate",
      pillClasses: "bg-status-warning-bg text-status-warning-fg",
      dotClass: "bg-status-warning-fg",
    };
  }
  if (score >= 25) {
    return {
      label: "Poor",
      pillClasses: "bg-status-warning-bg text-status-warning-fg",
      dotClass: "bg-status-warning-fg",
    };
  }
  return {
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
  const { label, pillClasses, dotClass } = getWqiLevel(score);

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-xs font-bold leading-[1.4]",
        pillClasses,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      title={`Water Quality Index: ${score}/100 (${label})`}
    >
      <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} aria-hidden />
      <span>
        WQI {score}/100{showLabel ? ` · ${label}` : ""}
      </span>
    </span>
  );
}

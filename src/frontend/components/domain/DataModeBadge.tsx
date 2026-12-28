import * as React from "react";

export type DataMode = "hardware" | "simulated" | "satellite";

/**
 * Transparent data provenance badge distinguishing physical ESP32 hardware
 * from simulated demo streams and satellite-only lakes.
 */
export function DataModeBadge({
  mode,
  compact = false,
}: {
  mode?: DataMode;
  compact?: boolean;
}) {
  if (!mode || mode === "satellite") return null;

  if (mode === "hardware") {
    return (
      <span
        className={[
          "inline-flex items-center gap-1.5 rounded-full border border-status-good-fg/40 bg-status-good-bg font-medium text-status-good-fg",
          compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-xs",
        ].join(" ")}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-status-good-fg" aria-hidden />
        <span>Live Hardware</span>
      </span>
    );
  }

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border border-border-default bg-bg-subtle font-medium text-text-secondary",
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-xs",
      ].join(" ")}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-text-link" aria-hidden />
      <span>Simulated Feed</span>
    </span>
  );
}

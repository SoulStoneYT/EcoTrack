import * as React from "react";
import type { WaterReading } from "@/frontend/data/mock-ecotrack";

export function ReadingCard({ reading }: { reading: WaterReading }) {
  return (
    <div className="rounded-lg border border-border-default bg-bg-surface p-4">
      <div className="text-xs font-medium text-text-secondary">
        {reading.parameter}
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="font-mono text-[28px] font-bold leading-[1.2] text-text-primary">
          {reading.value}
        </span>
        <span className="text-sm text-text-secondary">{reading.unit}</span>
      </div>
      <div className="mt-2 text-xs text-text-secondary">
        {reading.updatedAt}
      </div>
      <div
        className={`mt-1 text-xs font-medium ${
          reading.calibrationStatus === "Calibrated"
            ? "text-text-link"
            : "text-status-warning-fg"
        }`}
      >
        {reading.calibrationStatus}
      </div>
    </div>
  );
}

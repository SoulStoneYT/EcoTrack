"use client";

import * as React from "react";
import type { WaterReading } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export function ReadingCard({ reading }: { reading: WaterReading }) {
  const { tEnum, tTimeLabel } = useI18n();
  return (
    <div className="rounded-lg border border-border-default bg-bg-surface p-4">
      <div className="text-xs font-medium text-text-secondary">
        {tEnum("parameter", reading.parameter)}
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="font-mono text-[28px] font-bold leading-[1.2] text-text-primary">
          {reading.value}
        </span>
        <span className="text-sm text-text-secondary">{reading.unit}</span>
      </div>
      <div className="mt-2 text-xs text-text-secondary">
        {tTimeLabel(reading.updatedAt)}
      </div>
      <div
        className={`mt-1 text-xs font-medium ${
          reading.calibrationStatus === "Calibrated"
            ? "text-text-link"
            : "text-status-warning-fg"
        }`}
      >
        {tEnum("calibration", reading.calibrationStatus)}
      </div>
    </div>
  );
}

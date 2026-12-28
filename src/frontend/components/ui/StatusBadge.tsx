"use client";

import * as React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  CircleDashed,
  WifiOff,
  Info,
} from "lucide-react";
import type { WaterStatus } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export interface StatusBadgeProps {
  status: WaterStatus;
  label?: string;
  className?: string;
}

const STATUS_CONFIG: Record<
  WaterStatus,
  { classes: string; Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }
> = {
  good: {
    classes: "bg-status-good-bg text-status-good-fg",
    Icon: CheckCircle2,
  },
  warning: {
    classes: "bg-status-warning-bg text-status-warning-fg",
    Icon: AlertTriangle,
  },
  critical: {
    classes: "bg-status-critical-bg text-status-critical-fg",
    Icon: AlertOctagon,
  },
  nodata: {
    classes: "bg-status-nodata-bg text-status-nodata-fg",
    Icon: CircleDashed,
  },
  offline: {
    classes: "bg-status-nodata-bg text-status-nodata-fg border border-border-default",
    Icon: WifiOff,
  },
  info: {
    classes: "bg-status-info-bg text-status-info-fg",
    Icon: Info,
  },
};

export function StatusBadge({ status, label, className = "" }: StatusBadgeProps) {
  const { tEnum } = useI18n();
  const { classes, Icon } = STATUS_CONFIG[status];
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium uppercase tracking-[0.5px] leading-[1.4]",
        classes,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{label ?? tEnum("status", status)}</span>
    </span>
  );
}

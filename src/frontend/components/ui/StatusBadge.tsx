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

export interface StatusBadgeProps {
  status: WaterStatus;
  label?: string;
  className?: string;
}

const STATUS_CONFIG: Record<
  WaterStatus,
  { defaultLabel: string; classes: string; Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }
> = {
  good: {
    defaultLabel: "Good",
    classes: "bg-status-good-bg text-status-good-fg",
    Icon: CheckCircle2,
  },
  warning: {
    defaultLabel: "Warning",
    classes: "bg-status-warning-bg text-status-warning-fg",
    Icon: AlertTriangle,
  },
  critical: {
    defaultLabel: "Critical",
    classes: "bg-status-critical-bg text-status-critical-fg",
    Icon: AlertOctagon,
  },
  nodata: {
    defaultLabel: "Insufficient data",
    classes: "bg-status-nodata-bg text-status-nodata-fg",
    Icon: CircleDashed,
  },
  offline: {
    defaultLabel: "Offline",
    classes: "bg-status-nodata-bg text-status-nodata-fg border border-border-default",
    Icon: WifiOff,
  },
  info: {
    defaultLabel: "Info",
    classes: "bg-status-info-bg text-status-info-fg",
    Icon: Info,
  },
};

export function StatusBadge({ status, label, className = "" }: StatusBadgeProps) {
  const { defaultLabel, classes, Icon } = STATUS_CONFIG[status];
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
      <span>{label ?? defaultLabel}</span>
    </span>
  );
}

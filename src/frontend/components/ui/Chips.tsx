"use client";

import * as React from "react";
import { useI18n } from "@/i18n";

export interface FilterChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function FilterChip({
  active = false,
  className = "",
  children,
  ...props
}: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={[
        "inline-flex min-h-[44px] items-center justify-center rounded px-3 py-1 text-xs font-medium uppercase tracking-[0.5px] leading-[1.4] transition-colors cursor-pointer md:min-h-[32px]",
        active
          ? "bg-bg-brand text-text-on-brand border border-transparent"
          : "bg-bg-page text-text-primary border border-border-default hover:border-border-strong",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}

export function SourceTag({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { tEnum } = useI18n();
  const display = typeof children === "string" ? tEnum("source", children) : children;
  return (
    <span
      className={[
        "inline-flex items-center rounded bg-bg-subtle px-2.5 py-1 text-xs font-medium text-text-secondary",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {display}
    </span>
  );
}

export function FreshnessChip({
  freshness,
  className = "",
}: {
  freshness: "Current" | "Stale" | "Offline";
  className?: string;
}) {
  const { tEnum } = useI18n();
  const dotColor =
    freshness === "Current"
      ? "bg-brand-accent"
      : freshness === "Stale"
        ? "bg-status-warning-fg"
        : "bg-status-nodata-fg";

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden />
      <span>{tEnum("freshness", freshness)}</span>
    </span>
  );
}

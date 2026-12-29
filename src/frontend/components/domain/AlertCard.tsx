"use client";

import * as React from "react";
import Link from "next/link";
import type { AlertItem } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export function AlertCard({
  alert,
  headingAs = "h3",
  onMarkRead,
}: {
  alert: AlertItem;
  headingAs?: "h2" | "h3";
  onMarkRead?: (id: string) => void;
}) {
  const { t, tTimeLabel } = useI18n();
  const isCritical = alert.severity === "critical";
  const Heading = headingAs;
  const cleanModel = alert.mlAnomaly?.model
    ? alert.mlAnomaly.model.replace(/\s*\(fallback guard\)/gi, "").trim()
    : "";

  return (
    <article
      className={[
        "rounded-lg border border-border-default border-l-4 bg-bg-surface p-5 sm:p-6 space-y-2 shadow-sm",
        isCritical
          ? "border-l-status-critical-fg"
          : "border-l-status-warning-fg",
      ].join(" ")}
    >
      {alert.mlAnomaly && (
        <div
          className={`text-[11px] font-medium uppercase tracking-[0.5px] ${
            isCritical ? "text-status-critical-fg" : "text-status-warning-fg"
          }`}
        >
          {cleanModel} · {alert.mlAnomaly.label}
        </div>
      )}
      <Heading className="text-base font-semibold text-text-primary">
        {alert.title}
      </Heading>
      <p className="text-sm text-text-secondary leading-relaxed">{alert.body}</p>
      {alert.mlAnomaly && (
        <p className="font-mono text-xs font-medium text-text-secondary">
          {t("cards.anomalyScore", {
            score: alert.mlAnomaly.score.toFixed(2),
            delta: alert.mlAnomaly.delta,
          })}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-text-secondary">
          {tTimeLabel(alert.timestamp)} ·{" "}
          {alert.waterBodySlug ? (
            <Link
              href={`/water-bodies/${alert.waterBodySlug}`}
              className="text-text-primary underline decoration-current/40 underline-offset-2 hover:text-text-link transition-colors"
            >
              {alert.waterBodyName}
            </Link>
          ) : (
            <span>{alert.waterBodyName}</span>
          )}
        </p>
        {onMarkRead && alert.unread && (
          <button
            type="button"
            onClick={() => onMarkRead(alert.id)}
            className="text-xs font-medium text-text-link hover:underline cursor-pointer"
          >
            Mark read
          </button>
        )}
      </div>
    </article>
  );
}

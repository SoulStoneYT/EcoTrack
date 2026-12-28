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

  return (
    <article
      className={[
        "rounded-lg border p-6 space-y-2",
        isCritical
          ? "border-status-critical-fg bg-status-critical-bg"
          : "border-status-warning-fg bg-status-warning-bg",
      ].join(" ")}
    >
      {alert.mlAnomaly && (
        <div
          className={`text-[11px] font-medium uppercase tracking-[0.5px] ${
            isCritical ? "text-status-critical-fg" : "text-status-warning-fg"
          }`}
        >
          {alert.mlAnomaly.model} · {alert.mlAnomaly.label}
        </div>
      )}
      <Heading
        className={`text-sm font-medium ${
          isCritical ? "text-status-critical-fg" : "text-status-warning-fg"
        }`}
      >
        {alert.title}
      </Heading>
      <p className="text-sm text-text-primary leading-relaxed">{alert.body}</p>
      {alert.mlAnomaly && (
        <p
          className={`font-mono text-xs font-medium ${
            isCritical ? "text-status-critical-fg" : "text-status-warning-fg"
          }`}
        >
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

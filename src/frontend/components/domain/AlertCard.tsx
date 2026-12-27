import * as React from "react";
import Link from "next/link";
import type { AlertItem } from "@/frontend/data/mock-ecotrack";

export function AlertCard({
  alert,
  headingAs = "h3",
}: {
  alert: AlertItem;
  headingAs?: "h2" | "h3";
}) {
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
          Anomaly Score: {alert.mlAnomaly.score.toFixed(2)} ·{" "}
          {alert.mlAnomaly.delta}
        </p>
      )}
      <p className="text-xs font-medium text-text-secondary">
        {alert.timestamp} ·{" "}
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
    </article>
  );
}

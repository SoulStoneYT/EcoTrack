import * as React from "react";
import type { AlertItem } from "@/frontend/data/mock-ecotrack";

export function AlertCard({ alert }: { alert: AlertItem }) {
  const isCritical = alert.severity === "critical";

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
      <h3
        className={`text-sm font-medium ${
          isCritical ? "text-status-critical-fg" : "text-status-warning-fg"
        }`}
      >
        {alert.title}
      </h3>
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
        {alert.timestamp} · {alert.waterBodyName}
      </p>
    </article>
  );
}

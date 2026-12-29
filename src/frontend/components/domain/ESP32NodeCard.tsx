"use client";

import * as React from "react";
import type { Esp32Node } from "@/frontend/data/mock-ecotrack";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";
import { useI18n } from "@/i18n";

export function ESP32NodeCard({ node }: { node: Esp32Node }) {
  const { t, tEnum, tTimeLabel } = useI18n();
  return (
    <article className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-mono text-lg font-bold text-text-primary">
          {node.id}
        </h2>
        <StatusBadge
          status={node.status === "good" ? "good" : node.status}
          label={node.status === "good" ? t("cards.online") : tEnum("status", node.status)}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg bg-bg-subtle p-3">
          <div className="text-[11px] font-medium uppercase tracking-[0.5px] text-text-secondary">
            {t("cards.rssi")}
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-text-primary">
            {node.rssiDbm} dBm
          </div>
        </div>
        <div className="rounded-lg bg-bg-subtle p-3">
          <div className="text-[11px] font-medium uppercase tracking-[0.5px] text-text-secondary">
            {t("cards.battery")}
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-text-primary">
            {node.batteryVolts.toFixed(2)} V
          </div>
        </div>
        <div className="rounded-lg bg-bg-subtle p-3">
          <div className="text-[11px] font-medium uppercase tracking-[0.5px] text-text-secondary">
            {t("cards.buffer")}
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-text-primary">
            {t("cards.queued", { count: node.bufferedQueue })}
          </div>
        </div>
      </div>

      <p className="text-xs text-text-secondary">
        {t("cards.nodeMeta", {
          fw: node.firmwareVersion,
          lastSeen:
            !node.lastSeen || node.lastSeen.toLowerCase() === "unknown"
              ? "Never reported"
              : tTimeLabel(node.lastSeen),
          calibrated: tTimeLabel(node.calibratedAt),
        })}
      </p>
    </article>
  );
}

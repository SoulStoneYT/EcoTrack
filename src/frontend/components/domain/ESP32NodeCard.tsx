import * as React from "react";
import type { Esp32Node } from "@/frontend/data/mock-ecotrack";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";

export function ESP32NodeCard({ node }: { node: Esp32Node }) {
  return (
    <article className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-mono text-lg font-bold text-text-primary">
          {node.id}
        </h3>
        <StatusBadge
          status={node.status === "good" ? "good" : node.status}
          label={node.status === "good" ? "Online" : node.status}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg bg-bg-subtle p-3">
          <div className="text-[11px] font-medium uppercase tracking-[0.5px] text-text-secondary">
            RSSI
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-text-primary">
            {node.rssiDbm} dBm
          </div>
        </div>
        <div className="rounded-lg bg-bg-subtle p-3">
          <div className="text-[11px] font-medium uppercase tracking-[0.5px] text-text-secondary">
            Battery
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-text-primary">
            {node.batteryVolts.toFixed(2)} V
          </div>
        </div>
        <div className="rounded-lg bg-bg-subtle p-3">
          <div className="text-[11px] font-medium uppercase tracking-[0.5px] text-text-secondary">
            Buffer
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-text-primary">
            {node.bufferedQueue} queued
          </div>
        </div>
      </div>

      <p className="text-xs text-text-secondary">
        Firmware {node.firmwareVersion} · Last seen {node.lastSeen} · Calibrated{" "}
        {node.calibratedAt}
      </p>
    </article>
  );
}

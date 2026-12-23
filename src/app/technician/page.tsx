"use client";

import * as React from "react";
import {
  AppShell,
  Button,
  ESP32NodeCard,
  FilterChip,
  FormField,
  ListRow,
  StatusBadge,
} from "@/frontend/components";
import { ESP32_NODES } from "@/frontend/data/mock-ecotrack";

const CHECKS = [
  "TDS 1413 µS/cm",
  "Turbidity 0 NTU",
  "Probe cleaned",
] as const;

export default function TechnicianPage() {
  const [nodeIdInput, setNodeIdInput] = React.useState("esp32-powai-n02");
  const [gpsCoords, setGpsCoords] = React.useState("19.1268, 72.9056");
  const [selectedChecks, setSelectedChecks] = React.useState<string[]>([
    "TDS 1413 µS/cm",
    "Turbidity 0 NTU",
  ]);
  const [testResult, setTestResult] = React.useState<string | null>(null);
  const [logSaved, setLogSaved] = React.useState(false);

  const node =
    ESP32_NODES.find((n) => n.id.toLowerCase() === nodeIdInput.trim().toLowerCase()) ??
    ESP32_NODES[0];

  const toggleCheck = (item: string) => {
    setSelectedChecks((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 md:px-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Technician Field Mode
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            Register ESP32 node, test signal &amp; log calibration.
          </p>
        </div>

        {/* Lookup */}
        <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
          <FormField
            id="tech-node-id"
            label="Node ID (QR or manual)"
            value={nodeIdInput}
            onChange={(e) => setNodeIdInput(e.target.value)}
            placeholder="esp32-powai-n02"
          />
          <Button
            variant="secondary"
            fullWidth
            onClick={() => setNodeIdInput("esp32-powai-n02")}
          >
            Scan QR code
          </Button>
        </div>

        {/* Live Node Telemetry */}
        <ESP32NodeCard node={node} />

        <div className="space-y-2">
          <Button
            variant="primary"
            fullWidth
            onClick={() =>
              setTestResult(
                `Ping OK · ${node.id} responded in 42ms (${node.rssiDbm} dBm)`
              )
            }
          >
            Run connection test
          </Button>
          {testResult && (
            <p role="status" className="font-mono text-xs text-text-link">
              {testResult}
            </p>
          )}
        </div>

        {/* Calibration & Maintenance Log */}
        <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-text-primary">
              Location &amp; Calibration
            </h2>
            <p className="mt-1 font-mono text-xs text-text-secondary">
              Sampling interval: {node.samplingInterval} · GPS cached ({gpsCoords})
            </p>
          </div>

          <FormField
            id="tech-gps"
            label="Update On-Site GPS (Lat, Lng)"
            value={gpsCoords}
            onChange={(e) => setGpsCoords(e.target.value)}
            helperText="Auto-synced with Admin Device Registry when online."
          />

          <div className="flex flex-wrap gap-2">
            {CHECKS.map((item) => (
              <FilterChip
                key={item}
                active={selectedChecks.includes(item)}
                onClick={() => toggleCheck(item)}
              >
                {item}
              </FilterChip>
            ))}
          </div>

          <Button
            variant="primary"
            fullWidth
            onClick={() => setLogSaved(true)}
          >
            Save maintenance log
          </Button>
          {logSaved && (
            <p role="status" className="text-sm font-medium text-text-link">
              Maintenance log saved for {node.id} (queued for sync if offline).
            </p>
          )}
        </div>

        {/* Calibration Schedule */}
        <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-text-primary">
            Calibration &amp; cleaning schedule
          </h2>
          <ListRow
            title="TDS probe 1413 µS/cm"
            description="Last calibrated 12 Dec"
            trailing={<StatusBadge status="good" label="Current" />}
          />
          <ListRow
            title="Optical turbidity wiper"
            description="Due in 4 days"
            trailing={<StatusBadge status="warning" label="Due soon" />}
          />
        </div>
      </div>
    </AppShell>
  );
}

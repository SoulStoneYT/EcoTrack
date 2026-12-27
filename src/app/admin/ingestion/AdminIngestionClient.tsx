"use client";

import * as React from "react";
import {
  AppShell,
  Button,
  DataTable,
  DataTableSkeleton,
  RefetchOverlay,
  SkeletonBadge,
  SkeletonBlock,
  SkeletonRegion,
  SkeletonText,
  StatusBadge,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";

interface IngestionLogRow {
  id: string;
  nodeId: string;
  status: "valid" | "buffered" | "rejected";
  hmacVerified: boolean;
  errorReason: string | null;
  payload: unknown;
  receivedAt: string;
}

const SAMPLE_PAYLOAD = `{
  "node_id": "esp32-powai-n02",
  "water_body": "powai-lake",
  "tds_ppm": 320,
  "turbidity_ntu": 4.2,
  "temp_c": 26.4,
  "rssi_dbm": -64,
  "battery_v": 3.92,
  "fw": "v1.4.2-sim",
  "ts": "2026-12-25T12:00:00Z"
}`;

export default function AdminIngestionPage() {
  const [logs, setLogs] = React.useState<IngestionLogRow[]>([]);
  const [selectedId, setSelectedId] = React.useState<string>("");
  const [loading, setLoading] = React.useState(true);

  const loadLogs = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ingestion");
      if (!res.ok) return;
      const data = (await res.json()) as { items?: IngestionLogRow[] };
      const rows = data.items ?? [];
      setLogs(rows);
      if (rows[0] && !selectedId) {
        setSelectedId(rows[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  React.useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const selected = logs.find((l) => l.id === selectedId) ?? logs[0];

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              ESP32 Ingestion &amp; Validation Monitor
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Live telemetry packets, schema validation, HMAC checks, and offline
              buffer sync status.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void loadLogs()}>
            Refresh logs
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <div className="min-w-0">
            {loading && logs.length === 0 ? (
              <DataTableSkeleton
                columns={4}
                rows={6}
                label="Loading ingestion logs"
              />
            ) : logs.length === 0 ? (
              <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-2 text-sm text-text-secondary">
                <p className="font-medium text-text-primary">
                  No ingestion packets received yet.
                </p>
                <p>
                  Run <code className="font-mono text-xs">node scripts/simulate-esp32.mjs --normal</code>{" "}
                  to stream test telemetry into <code className="font-mono text-xs">POST /api/ingest</code>.
                </p>
              </div>
            ) : (
              <RefetchOverlay active={loading} label="Refreshing...">
                <DataTable<IngestionLogRow>
                caption="ESP32 ingestion packets"
                rows={logs}
                rowKey={(n) => n.id}
                onRowClick={(n) => setSelectedId(n.id)}
                columns={[
                  {
                    key: "node",
                    header: "Node",
                    render: (n) => (
                      <span className="font-mono text-sm font-medium">
                        {n.nodeId}
                      </span>
                    ),
                  },
                  {
                    key: "status",
                    header: "Validation",
                    render: (n) => (
                      <StatusBadge
                        status={
                          n.status === "valid"
                            ? "good"
                            : n.status === "buffered"
                              ? "warning"
                              : "critical"
                        }
                        label={
                          n.status === "valid"
                            ? "Valid JSON"
                            : n.status === "buffered"
                              ? "Buffered"
                              : "Rejected"
                        }
                      />
                    ),
                  },
                  {
                    key: "hmac",
                    header: "HMAC",
                    render: (n) => (
                      <span className="font-mono text-xs text-text-secondary">
                        {n.hmacVerified ? "Verified" : "Failed"}
                      </span>
                    ),
                  },
                  {
                    key: "seen",
                    header: "Received",
                    render: (n) => (
                      <span className="text-xs text-text-secondary">
                        {n.receivedAt}
                      </span>
                    ),
                  },
                ]}
              />
              </RefetchOverlay>
            )}
          </div>

          {loading && logs.length === 0 ? (
            <SkeletonRegion
              label="Loading packet payload"
              className="min-w-0 space-y-4 rounded-lg border border-border-default bg-bg-surface p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <SkeletonBlock className="h-5 w-40" />
                <SkeletonBadge width="w-20" />
              </div>
              <div className="rounded-lg bg-bg-page border border-border-default p-4">
                <SkeletonText lines={8} lineHeight="h-3" />
              </div>
              <SkeletonText lines={2} lineHeight="h-3" />
            </SkeletonRegion>
          ) : (
            <aside className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                ESP32 Payload Detail
              </h2>
              <StatusBadge
                status={
                  !selected
                    ? "info"
                    : selected.status === "rejected"
                      ? "critical"
                      : "good"
                }
                label={
                  !selected
                    ? "Contract"
                    : selected.status === "rejected"
                      ? "Rejected"
                      : "Schema OK"
                }
              />
            </div>

            <pre className="overflow-x-auto rounded-lg bg-bg-subtle p-4 font-mono text-xs leading-relaxed text-text-primary">
              <code>
                {selected
                  ? JSON.stringify(selected.payload, null, 2)
                  : SAMPLE_PAYLOAD}
              </code>
            </pre>

            <div className="space-y-1 text-xs text-text-secondary">
              {selected ? (
                <>
                  <p
                    className={
                      selected.hmacVerified
                        ? "text-text-link font-medium"
                        : "text-status-critical-fg font-medium"
                    }
                  >
                    {selected.hmacVerified
                      ? "✓ HMAC signature verified"
                      : "✕ HMAC signature failed"}
                  </p>
                  {selected.errorReason ? (
                    <p className="text-status-critical-fg">
                      Reason: {selected.errorReason}
                    </p>
                  ) : (
                    <p>✓ Ranges within sensor bounds</p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-text-link font-medium">
                    ✓ Expects X-Signature HMAC-SHA256 header
                  </p>
                  <p>✓ Accepts single JSON packet or batch array</p>
                </>
              )}
            </div>
          </aside>
          )}
        </div>
      </div>
    </AppShell>
  );
}

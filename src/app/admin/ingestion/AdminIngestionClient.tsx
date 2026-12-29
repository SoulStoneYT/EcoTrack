"use client";

import * as React from "react";
import { Activity, AlertTriangle, CheckCircle2, Pause, Play, ShieldAlert } from "lucide-react";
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

interface DemoNodeOption {
  id: string;
  waterBodyName: string;
  status: string;
}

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
  const [nodes, setNodes] = React.useState<DemoNodeOption[]>([]);
  const [selectedNodeId, setSelectedNodeId] = React.useState("esp32-powai-n02");
  const [pulseRunning, setPulseRunning] = React.useState(false);
  const [pulseCount, setPulseCount] = React.useState(0);
  const [demoMsg, setDemoMsg] = React.useState<string | null>(null);
  const [demoBusy, setDemoBusy] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<string>("");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/nodes")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: DemoNodeOption[] }) => {
        const list = data.items ?? [];
        setNodes(list);
        if (list[0]) {
          setSelectedNodeId((prev) =>
            list.some((n) => n.id === prev) ? prev : list[0].id
          );
        }
      })
      .catch(() => {});
  }, []);

  const loadLogs = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ingestion");
      if (!res.ok) return;
      const data = (await res.json()) as { items?: IngestionLogRow[] };
      const rows = data.items ?? [];
      setLogs(rows);
      if (rows[0]) {
        setSelectedId((prev) => prev || rows[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/ingestion")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: IngestionLogRow[] } | null) => {
        if (!active || !data) return;
        const rows = data.items ?? [];
        setLogs(rows);
        if (rows[0]) {
          setSelectedId((prev) => prev || rows[0].id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const sendDemoAction = React.useCallback(
    async (action: "normal" | "dumping" | "recover" | "bad-sig", silent = false) => {
      if (!silent) {
        setDemoBusy(true);
        setDemoMsg(null);
      }
      try {
        const res = await fetch("/api/admin/demo-pulse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nodeId: selectedNodeId, action }),
        });
        const data = (await res.json()) as {
          error?: string;
          packet?: { tds_ppm?: number; turbidity_ntu?: number; temp_c?: number };
        };
        if (!silent) {
          if (action === "bad-sig") {
            setDemoMsg(
              res.status === 401
                ? `HMAC rejection verified (HTTP 401) for ${selectedNodeId}.`
                : data.error ?? `Unexpected HTTP ${res.status}`
            );
          } else if (!res.ok) {
            setDemoMsg(data.error ?? `Failed (HTTP ${res.status}).`);
          } else if (action === "dumping") {
            setDemoMsg(
              `Injected dumping spike on ${selectedNodeId} (TDS ${data.packet?.tds_ppm} ppm, Turb ${data.packet?.turbidity_ntu} NTU). Alert + ML + Remediation triggered.`
            );
          } else if (action === "recover") {
            setDemoMsg(
              `Triggered clean recovery on ${selectedNodeId} (TDS ${data.packet?.tds_ppm} ppm, Turb ${data.packet?.turbidity_ntu} NTU).`
            );
          }
          await loadLogs();
        } else if (res.ok) {
          setPulseCount((c) => c + 1);
        }
      } catch {
        if (!silent) setDemoMsg("Network error triggering demo pulse.");
      } finally {
        if (!silent) setDemoBusy(false);
      }
    },
    [selectedNodeId, loadLogs]
  );

  // Browser-driven 1s live pulse for viva demos (zero background server cost)
  React.useEffect(() => {
    if (!pulseRunning) return;
    let ticks = 0;
    const timer = setInterval(() => {
      ticks += 1;
      void sendDemoAction("normal", true);
      if (ticks % 5 === 0) void loadLogs();
    }, 1000);
    return () => clearInterval(timer);
  }, [pulseRunning, sendDemoAction, loadLogs]);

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

        {/* Viva Demo Control Panel */}
        <section className="rounded-xl border border-border-default bg-bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-text-link" aria-hidden />
              <h2 className="font-display text-base font-semibold text-text-primary">
                Viva Demo Control Panel
              </h2>
              {pulseRunning && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-status-good-bg px-2.5 py-0.5 font-mono text-[11px] font-medium text-status-good-fg">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-status-good-fg" aria-hidden />
                  1s Pulse Active ({pulseCount})
                </span>
              )}
            </div>
            <label className="flex items-center gap-2 text-xs text-text-secondary">
              <span>Target node:</span>
              <select
                value={selectedNodeId}
                onChange={(e) => setSelectedNodeId(e.target.value)}
                className="h-9 rounded-lg border border-border-default bg-bg-page px-2.5 font-mono text-xs text-text-primary"
              >
                {nodes.length > 0 ? (
                  nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.id} ({n.waterBodyName})
                    </option>
                  ))
                ) : (
                  <option value="esp32-powai-n02">esp32-powai-n02</option>
                )}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={pulseRunning ? "secondary" : "primary"}
              size="sm"
              onClick={() => setPulseRunning((prev) => !prev)}
            >
              {pulseRunning ? (
                <Pause className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden />
              )}
              <span>{pulseRunning ? "Pause 1s Live Pulse" : "Start 1s Live Pulse"}</span>
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={demoBusy}
              onClick={() => void sendDemoAction("dumping")}
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
              <span>Inject Dumping Spike</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={demoBusy}
              onClick={() => void sendDemoAction("recover")}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
              <span>Trigger Recovery</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={demoBusy}
              onClick={() => void sendDemoAction("bad-sig")}
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
              <span>Test Bad HMAC</span>
            </Button>
          </div>

          {demoMsg && (
            <p
              role="status"
              className="rounded-lg border border-border-default bg-bg-page px-3.5 py-2 text-xs font-medium text-text-link"
            >
              {demoMsg}
            </p>
          )}
        </section>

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

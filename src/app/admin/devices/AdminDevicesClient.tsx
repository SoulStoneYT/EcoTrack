"use client";

import * as React from "react";
import Link from "next/link";
import {
  AppShell,
  Button,
  Checkbox,
  DataTable,
  DataTableSkeleton,
  FilterChip,
  FormField,
  InspectorDrawerSkeleton,
  StatusBadge,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import type { Esp32Node } from "@/frontend/data/mock-ecotrack";

const INTERVALS = ["30s", "1m", "5m", "15m", "30m"] as const;
const BATTERY_ESTIMATE: Record<(typeof INTERVALS)[number], string> = {
  "30s": "~4 days",
  "1m": "~8 days",
  "5m": "~18 days",
  "15m": "~28 days",
  "30m": "~42 days",
};

export default function AdminDevicesPage() {
  const [nodes, setNodes] = React.useState<Esp32Node[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<"all" | "online" | "offline">("all");
  const [selectedId, setSelectedId] = React.useState<string>("");
  const [tdsChecked, setTdsChecked] = React.useState(true);
  const [turbChecked, setTurbChecked] = React.useState(true);
  const [actionMsg, setActionMsg] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [lat, setLat] = React.useState("19.1268");
  const [lng, setLng] = React.useState("72.9056");
  const [interval, setInterval] = React.useState<Esp32Node["samplingInterval"]>("5m");
  const [probeTemp, setProbeTemp] = React.useState(true);
  const [probeTds, setProbeTds] = React.useState(true);
  const [probeTurb, setProbeTurb] = React.useState(true);
  const [syncPending, setSyncPending] = React.useState(false);

  const [showRegister, setShowRegister] = React.useState(false);
  const [newNodeId, setNewNodeId] = React.useState("");
  const [newNodeWbId, setNewNodeWbId] = React.useState("");
  const [waterBodyOpts, setWaterBodyOpts] = React.useState<
    Array<{ id: string; name: string }>
  >([]);
  const [revealedSecret, setRevealedSecret] = React.useState<{
    nodeId: string;
    secret: string;
  } | null>(null);

  React.useEffect(() => {
    fetch("/api/water-bodies")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: Array<{ id: string; name: string }> }) => {
        setWaterBodyOpts(data.items ?? []);
      })
      .catch(() => {});
  }, []);

  const handleRegisterNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setActionMsg(null);
    setRevealedSecret(null);
    try {
      const res = await fetch("/api/admin/nodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: newNodeId.trim(),
          waterBodyId: newNodeWbId || null,
          lat: Number(lat),
          lng: Number(lng),
          samplingInterval: interval,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        hmacSecret?: string;
        node?: { id: string };
      };
      if (!res.ok) {
        setActionMsg(data.error ?? "Failed to register node.");
        return;
      }
      if (data.hmacSecret && data.node?.id) {
        setRevealedSecret({ nodeId: data.node.id, secret: data.hmacSecret });
      }
      setActionMsg(`Registered node "${data.node?.id ?? newNodeId}". Save the one-time HMAC secret below.`);
      setNewNodeId("");
      setShowRegister(false);
      await loadNodes();
    } finally {
      setSaving(false);
    }
  };

  const handleRotateSecret = async () => {
    if (!selected) return;
    setSaving(true);
    setActionMsg(null);
    setRevealedSecret(null);
    try {
      const res = await fetch(
        `/api/admin/nodes/${encodeURIComponent(selected.id)}/secret`,
        { method: "POST" }
      );
      const data = (await res.json()) as { error?: string; hmacSecret?: string };
      if (!res.ok) {
        setActionMsg(data.error ?? "Failed to rotate HMAC secret.");
        return;
      }
      if (data.hmacSecret) {
        setRevealedSecret({ nodeId: selected.id, secret: data.hmacSecret });
      }
      setActionMsg(`Rotated HMAC secret for ${selected.id}. Copy it now — shown once.`);
    } finally {
      setSaving(false);
    }
  };

  const applySelection = React.useCallback((node: Esp32Node) => {
    setSelectedId(node.id);
    setLat(String(node.coordinates.lat));
    setLng(String(node.coordinates.lng));
    setInterval(node.samplingInterval);
    setProbeTemp(node.activeProbes.temperature);
    setProbeTds(node.activeProbes.tds);
    setProbeTurb(node.activeProbes.turbidity);
    setSyncPending(false);
  }, []);

  const loadNodes = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/nodes");
      const data = (await res.json()) as { items?: Esp32Node[] };
      const list = data.items ?? [];
      setNodes(list);
      if (list[0] && !selectedId) {
        applySelection(list[0]);
      }
    } finally {
      setLoading(false);
    }
  }, [applySelection, selectedId]);

  React.useEffect(() => {
    void loadNodes();
  }, [loadNodes]);

  const selected = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const onlineCount = nodes.filter((n) => n.status !== "offline").length;
  const offlineCount = nodes.filter((n) => n.status === "offline").length;

  const filtered = nodes.filter((n) => {
    if (filter === "online") return n.status !== "offline";
    if (filter === "offline") return n.status === "offline";
    return true;
  });

  const handleLogCalibration = async () => {
    if (!selected) return;
    setSaving(true);
    setActionMsg(null);
    const checks = [
      ...(tdsChecked ? ["TDS 1413 µS/cm"] : []),
      ...(turbChecked ? ["Turbidity 0 NTU"] : []),
    ];
    try {
      const res = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeId: selected.id, checks }),
      });
      const data = await res.json();
      setActionMsg(
        res.ok
          ? `Calibration logged for ${selected.id}.`
          : data.error ?? "Failed to log calibration."
      );
      if (res.ok) await loadNodes();
    } finally {
      setSaving(false);
    }
  };

  const handlePing = async () => {
    if (!selected) return;
    setSaving(true);
    setActionMsg(null);
    try {
      const res = await fetch(
        `/api/nodes/${encodeURIComponent(selected.id)}/ping`,
        { method: "POST" }
      );
      const data = await res.json();
      setActionMsg(
        res.ok
          ? `Last heartbeat for ${data.nodeId}: ${data.lastSeen} (${data.rssiDbm} dBm).`
          : data.error ?? "Ping failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!selected) return;
    setSaving(true);
    setActionMsg(null);
    try {
      const res = await fetch(
        `/api/admin/nodes/${encodeURIComponent(selected.id)}/config`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: Number(lat),
            lng: Number(lng),
            samplingInterval: interval,
            activeProbes: {
              temperature: probeTemp,
              tds: probeTds,
              turbidity: probeTurb,
            },
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setActionMsg(data.error ?? "Failed to save node config.");
        return;
      }
      setSyncPending(true);
      setActionMsg(
        `Saved config (${lat}, ${lng} · ${interval}) — pending sync on next heartbeat.`
      );
      await loadNodes();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
        <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl font-bold text-text-primary">
                  ESP32 Sensor Fleet
                </h1>
                <p className="mt-1 text-sm text-text-secondary">
                  {loading
                    ? "Loading nodes..."
                    : `${nodes.length} nodes · ${onlineCount} online · ${offlineCount} offline > 6h`}
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowRegister((prev) => !prev)}
              >
                {showRegister ? "Cancel" : "+ Register Node"}
              </Button>
            </div>

            {revealedSecret && (
              <div className="rounded-lg border border-status-warning-fg/40 bg-status-warning-bg p-4 space-y-2 text-xs">
                <div className="font-semibold text-status-warning-fg">
                  One-time HMAC Secret for {revealedSecret.nodeId} (copy now — not shown again)
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="break-all rounded bg-bg-surface px-2.5 py-1 font-mono text-text-primary">
                    {revealedSecret.secret}
                  </code>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void navigator.clipboard.writeText(revealedSecret.secret);
                      setActionMsg("Copied HMAC secret to clipboard.");
                    }}
                  >
                    Copy
                  </Button>
                </div>
              </div>
            )}

            {showRegister && (
              <form
                onSubmit={handleRegisterNode}
                className="grid gap-3 rounded-lg border border-border-default bg-bg-surface p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
              >
                <FormField
                  id="new-node-id"
                  label="New Node ID"
                  value={newNodeId}
                  onChange={(e) => setNewNodeId(e.target.value)}
                  placeholder="esp32-bench-02"
                  className="font-mono"
                  required
                />
                <div className="space-y-1.5">
                  <label htmlFor="new-node-wb" className="block text-sm font-medium text-text-primary">
                    Assign Water Body
                  </label>
                  <select
                    id="new-node-wb"
                    value={newNodeWbId}
                    onChange={(e) => setNewNodeWbId(e.target.value)}
                    className="h-[42px] w-full rounded-lg border border-border-default bg-bg-surface px-3 text-sm text-text-primary"
                  >
                    <option value="">Unassigned</option>
                    {waterBodyOpts.map((wb) => (
                      <option key={wb.id} value={wb.id}>
                        {wb.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Button type="submit" variant="primary" disabled={saving}>
                  Create &amp; Generate Secret
                </Button>
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
                All ({nodes.length})
              </FilterChip>
              <FilterChip active={filter === "online"} onClick={() => setFilter("online")}>
                Online ({onlineCount})
              </FilterChip>
              <FilterChip active={filter === "offline"} onClick={() => setFilter("offline")}>
                Offline ({offlineCount})
              </FilterChip>
            </div>

            {loading && nodes.length === 0 ? (
              <DataTableSkeleton
                columns={4}
                rows={6}
                label="Loading ESP32 sensor fleet"
              />
            ) : (
              <DataTable<Esp32Node>
                caption="ESP32 sensor fleet"
                rows={filtered}
                rowKey={(n) => n.id}
                onRowClick={(n) => {
                  applySelection(n);
                  setActionMsg(null);
                }}
                columns={[
                  {
                    key: "id",
                    header: "Node ID",
                    render: (n) => (
                      <span className="font-mono text-sm font-medium">{n.id}</span>
                    ),
                  },
                  {
                    key: "waterBody",
                    header: "Water Body",
                    render: (n) => n.waterBodyName,
                  },
                  {
                    key: "status",
                    header: "Status",
                    render: (n) => (
                      <StatusBadge
                        status={n.status === "good" ? "good" : n.status}
                        label={n.status === "good" ? "Online" : n.status}
                      />
                    ),
                  },
                  {
                    key: "telemetry",
                    header: "Telemetry",
                    render: (n) => (
                      <span className="font-mono text-xs text-text-secondary">
                        {n.rssiDbm} dBm · {n.batteryVolts.toFixed(2)}V ·{" "}
                        {n.bufferedQueue} queued
                      </span>
                    ),
                  },
                ]}
              />
            )}
          </div>

          {loading && !selected ? (
            <InspectorDrawerSkeleton actions={2} />
          ) : selected && (
            <aside className="min-w-0 h-fit rounded-lg border border-border-default bg-bg-surface p-6 space-y-5">
              <div>
                <h2 className="font-mono text-xl font-bold text-text-primary">
                  {selected.id}
                </h2>
                <p className="mt-1 font-mono text-xs text-text-link">
                  FW {selected.firmwareVersion} · RSSI {selected.rssiDbm} dBm ·{" "}
                  {selected.batteryVolts.toFixed(2)}V · {selected.bufferedQueue}{" "}
                  queued
                </p>
              </div>

              <div className="space-y-3 border-t border-border-default pt-4">
                <h3 className="font-display text-base font-medium text-text-primary">
                  Calibration checklist
                </h3>
                <div className="flex flex-col gap-3">
                  <Checkbox
                    label="TDS 1413 µS/cm verified"
                    checked={tdsChecked}
                    onCheckedChange={(v) => setTdsChecked(Boolean(v))}
                  />
                  <Checkbox
                    label="Turbidity 0 NTU verified"
                    checked={turbChecked}
                    onCheckedChange={(v) => setTurbChecked(Boolean(v))}
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={saving}
                    onClick={() => void handleLogCalibration()}
                  >
                    Log calibration
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={saving}
                    onClick={() => void handlePing()}
                  >
                    Ping node
                  </Button>
                </div>
              </div>

              <div className="space-y-4 border-t border-border-default pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-medium text-text-primary">
                    Hardware &amp; Telemetry Config
                  </h3>
                  <Link
                    href="/explore"
                    className="text-xs font-medium text-text-link hover:underline"
                  >
                    Verify on Map
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    id="node-lat"
                    label="Latitude"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="font-mono"
                  />
                  <FormField
                    id="node-lng"
                    label="Longitude"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    className="font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-text-primary">
                      Sampling Interval
                    </span>
                    <span className="text-text-secondary">
                      Nominal autonomy: {BATTERY_ESTIMATE[interval]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {INTERVALS.map((iv) => (
                      <FilterChip
                        key={iv}
                        active={interval === iv}
                        onClick={() => setInterval(iv)}
                      >
                        {iv}
                      </FilterChip>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-text-primary">
                    Active Probes
                  </span>
                  <div className="flex flex-col gap-2">
                    <Checkbox
                      label="Temperature"
                      checked={probeTemp}
                      onCheckedChange={(v) => setProbeTemp(Boolean(v))}
                    />
                    <Checkbox
                      label="TDS"
                      checked={probeTds}
                      onCheckedChange={(v) => setProbeTds(Boolean(v))}
                    />
                    <Checkbox
                      label="Turbidity"
                      checked={probeTurb}
                      onCheckedChange={(v) => setProbeTurb(Boolean(v))}
                    />
                  </div>
                </div>

                <Button
                  variant="primary"
                  fullWidth
                  disabled={saving}
                  onClick={() => void handleSaveConfig()}
                >
                  Save &amp; Push Config to Node
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  disabled={saving}
                  onClick={() => void handleRotateSecret()}
                >
                  Rotate Device HMAC Secret
                </Button>

                {syncPending && (
                  <p role="status" className="text-xs font-medium text-status-warning-fg">
                    Pending sync on next heartbeat
                  </p>
                )}
              </div>

              {actionMsg && (
                <p role="status" className="text-xs font-medium text-text-link">
                  {actionMsg}
                </p>
              )}
            </aside>
          )}
        </div>
      </div>
    </AppShell>
  );
}

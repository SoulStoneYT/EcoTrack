"use client";

import * as React from "react";
import Link from "next/link";
import {
  AppShell,
  Button,
  ESP32NodeCard,
  ESP32NodeCardSkeleton,
  FilterChip,
  FormField,
  StatusBadge,
} from "@/frontend/components";
import { useUserRole } from "@/frontend/context/RoleContext";
import type { Esp32Node } from "@/frontend/data/mock-ecotrack";

const CHECKS = [
  "TDS 1413 µS/cm",
  "Turbidity 0 NTU",
  "Probe cleaned",
] as const;

export default function TechnicianPage() {
  const { role, profile, loading: authLoading } = useUserRole();
  const [nodes, setNodes] = React.useState<Esp32Node[]>([]);
  const [nodesLoading, setNodesLoading] = React.useState(true);
  const [nodeIdInput, setNodeIdInput] = React.useState("esp32-powai-n02");
  const [selectedChecks, setSelectedChecks] = React.useState<string[]>([
    "TDS 1413 µS/cm",
    "Turbidity 0 NTU",
  ]);
  const [gpsLat, setGpsLat] = React.useState("19.1268");
  const [gpsLng, setGpsLng] = React.useState("72.9056");
  const [notes, setNotes] = React.useState("");
  const [testResult, setTestResult] = React.useState<string | null>(null);
  const [logStatus, setLogStatus] = React.useState<string | null>(null);
  const [pinging, setPinging] = React.useState(false);
  const [savingLog, setSavingLog] = React.useState(false);
  const busy = pinging || savingLog;

  const fetchNodes = React.useCallback(async () => {
    try {
      const res = await fetch("/api/nodes");
      if (!res.ok) return;
      const data = (await res.json()) as { items?: Esp32Node[] };
      const list = data.items ?? [];
      setNodes(list);
      if (list[0]) {
        setGpsLat((prev) => prev || String(list[0].coordinates.lat));
        setGpsLng((prev) => prev || String(list[0].coordinates.lng));
      }
    } catch {
      // ignore
    } finally {
      setNodesLoading(false);
    }
  }, []);

  const loadNodes = React.useCallback(async () => {
    setNodesLoading(true);
    await fetchNodes();
  }, [fetchNodes]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/nodes")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: Esp32Node[] } | null) => {
        if (!active || !data) return;
        const list = data.items ?? [];
        setNodes(list);
        if (list[0]) {
          setGpsLat(String(list[0].coordinates.lat));
          setGpsLng(String(list[0].coordinates.lng));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setNodesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const matchedNode =
    nodes.find((n) => n.id.toLowerCase() === nodeIdInput.trim().toLowerCase()) ??
    null;
  const node = matchedNode ?? nodes[0];

  const toggleCheck = (item: string) => {
    setSelectedChecks((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handlePing = async () => {
    if (!node) return;
    setPinging(true);
    setTestResult(null);
    try {
      const res = await fetch(`/api/nodes/${encodeURIComponent(node.id)}/ping`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setTestResult(data.error ?? "Connection test failed.");
        return;
      }
      setTestResult(
        `Heartbeat ${data.status.toUpperCase()} · ${data.nodeId} last seen ${data.lastSeen} (${data.rssiDbm} dBm, ${data.batteryVolts}V, ${data.bufferedQueue} queued)`
      );
    } catch {
      setTestResult("Network error running connection test.");
    } finally {
      setPinging(false);
    }
  };

  const handleSaveLog = async () => {
    if (!node) return;
    setSavingLog(true);
    setLogStatus(null);
    try {
      const res = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId: node.id,
          checks: selectedChecks,
          gpsLat: Number(gpsLat),
          gpsLng: Number(gpsLng),
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLogStatus(data.error ?? "Could not save maintenance log.");
        return;
      }
      setNotes("");
      setLogStatus(`Maintenance log saved for ${node.id} & recorded in audit trail.`);
      await loadNodes();
    } catch {
      setLogStatus("Network error while saving log.");
    } finally {
      setSavingLog(false);
    }
  };

  const isStaff = profile && (role === "Technician" || role === "Admin");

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

        {!authLoading && !isStaff && (
          <div className="rounded-lg border border-status-warning-fg bg-status-warning-bg p-5 space-y-3">
            <StatusBadge status="warning" label="Technician or Admin role required" />
            <p className="text-sm text-text-primary">
              You can preview node telemetry below, but saving maintenance logs or
              running ping tests requires a Technician or Admin account.
            </p>
            <Link
              href="/account?next=/technician"
              className="inline-flex h-[38px] items-center justify-center rounded-lg bg-bg-brand px-4 text-xs font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
            >
              Sign in as staff
            </Link>
          </div>
        )}

        <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
          <FormField
            id="tech-node-id"
            label="Node ID (QR or manual)"
            value={nodeIdInput}
            onChange={(e) => {
              const nextVal = e.target.value;
              setNodeIdInput(nextVal);
              const exact = nodes.find(
                (n) => n.id.toLowerCase() === nextVal.trim().toLowerCase()
              );
              if (exact) {
                setGpsLat(String(exact.coordinates.lat));
                setGpsLng(String(exact.coordinates.lng));
              }
            }}
            placeholder="esp32-powai-n02"
            list="tech-nodes-list"
          />
          <datalist id="tech-nodes-list">
            {nodes.map((n) => (
              <option key={n.id} value={n.id} />
            ))}
          </datalist>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              const target = nodes[0];
              if (target) {
                setNodeIdInput(target.id);
                setGpsLat(String(target.coordinates.lat));
                setGpsLng(String(target.coordinates.lng));
              } else {
                setNodeIdInput("esp32-powai-n02");
              }
            }}
          >
            Select active node
          </Button>
        </div>

        {nodesLoading && !node ? (
          <ESP32NodeCardSkeleton />
        ) : (
          node && <ESP32NodeCard node={node} />
        )}

        <div className="space-y-2">
          <Button
            variant="primary"
            fullWidth
            loading={pinging}
            disabled={busy || !node || !isStaff}
            onClick={() => void handlePing()}
          >
            {pinging ? "Testing connection..." : "Run connection test"}
          </Button>
          {testResult && (
            <p role="status" className="font-mono text-xs text-text-link">
              {testResult}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-text-primary">
              Location &amp; Calibration
            </h2>
            <p className="mt-1 font-mono text-xs text-text-secondary">
              Sampling interval: {node?.samplingInterval ?? "—"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              id="tech-lat"
              label="GPS Latitude"
              value={gpsLat}
              onChange={(e) => setGpsLat(e.target.value)}
              className="font-mono"
            />
            <FormField
              id="tech-lng"
              label="GPS Longitude"
              value={gpsLng}
              onChange={(e) => setGpsLng(e.target.value)}
              className="font-mono"
            />
          </div>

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

          <FormField
            id="tech-notes"
            label="Field notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Cleaned biofouling on turbidity lens..."
          />

          <Button
            variant="primary"
            fullWidth
            loading={savingLog}
            disabled={busy || !node || !isStaff}
            onClick={() => void handleSaveLog()}
          >
            {savingLog ? "Saving..." : "Save maintenance log"}
          </Button>

          {logStatus && (
            <p role="status" className="text-xs font-medium text-text-link">
              {logStatus}
            </p>
          )}
        </div>
      </div>
    </AppShell>
  );
}

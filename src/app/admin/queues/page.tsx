"use client";

import * as React from "react";
import {
  AppShell,
  Button,
  DataTable,
  FilterChip,
  RemediationPlanPanel,
  StandardsComplianceCard,
  StatusBadge,
  WQIBadge,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import { COMPLIANCE_CHECKS, REMEDIATION_PLAN } from "@/frontend/data/mock-ecotrack";

interface QueueRow {
  id: string;
  item: string;
  waterBody: string;
  category: "Alerts" | "Devices" | "Reports";
  status: "warning" | "offline" | "info";
  wqi: number;
  anomalyScore?: string;
  time: string;
  notes: string;
}

const QUEUE_ITEMS: QueueRow[] = [
  {
    id: "q-1",
    item: "Turbidity spike above threshold",
    waterBody: "Powai Lake",
    category: "Alerts",
    status: "warning",
    wqi: 62,
    anomalyScore: "Isolation Forest · Anomaly Score: 0.91 · TDS +180 ppm in 15m",
    time: "Today, 09:42",
    notes: "Turbidity reached 6.8 NTU at esp32-powai-n02; awaiting 2nd reading.",
  },
  {
    id: "q-2",
    item: "esp32-vihar-n04 offline > 6h",
    waterBody: "Vihar Lake",
    category: "Devices",
    status: "offline",
    wqi: 62,
    time: "Yesterday",
    notes: "Last RSSI -91 dBm, battery 3.41V, 14 readings buffered locally.",
  },
  {
    id: "q-3",
    item: "November summary draft ready",
    waterBody: "Powai Lake",
    category: "Reports",
    status: "info",
    wqi: 84,
    time: "12 Dec",
    notes: "AI-assisted draft verified against 30d sensor & Sentinel-2 logs.",
  },
];

export default function AdminQueuesPage() {
  const [filter, setFilter] = React.useState<"All" | "Alerts" | "Devices" | "Reports">("All");
  const [selectedId, setSelectedId] = React.useState("q-1");
  const [decision, setDecision] = React.useState<string | null>(null);

  const filtered = QUEUE_ITEMS.filter(
    (item) => filter === "All" || item.category === filter
  );
  const selected =
    QUEUE_ITEMS.find((item) => item.id === selectedId) ?? QUEUE_ITEMS[0];

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="min-w-0 space-y-5">
            <h1 className="font-display text-3xl font-bold text-text-primary">
              Admin Review Queue
            </h1>

            <div className="flex flex-wrap gap-2">
              {(["All", "Alerts", "Devices", "Reports"] as const).map((tab) => (
                <FilterChip
                  key={tab}
                  active={filter === tab}
                  onClick={() => setFilter(tab)}
                >
                  {tab}
                </FilterChip>
              ))}
            </div>

            <DataTable<QueueRow>
              caption="Admin review queue"
              rows={filtered}
              rowKey={(r) => r.id}
              onRowClick={(r) => {
                setSelectedId(r.id);
                setDecision(null);
              }}
              columns={[
                { key: "item", header: "Item", render: (r) => r.item },
                {
                  key: "waterBody",
                  header: "Water Body",
                  render: (r) => r.waterBody,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => <StatusBadge status={r.status} />,
                },
                {
                  key: "time",
                  header: "Time",
                  render: (r) => (
                    <span className="text-xs text-text-secondary">
                      {r.time}
                    </span>
                  ),
                },
              ]}
            />
          </div>

          <aside className="min-w-0 h-fit rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <WQIBadge score={selected.wqi} showLabel />
            </div>
            {selected.anomalyScore && (
              <p className="font-mono text-xs font-medium text-status-critical-fg">
                {selected.anomalyScore}
              </p>
            )}
            <h2 className="font-display text-xl font-semibold text-text-primary">
              {selected.item}
            </h2>
            <p className="text-sm text-text-secondary">
              {selected.waterBody} · {selected.time}
            </p>
            <p className="text-sm text-text-primary leading-relaxed">
              {selected.notes}
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setDecision(`Approved "${selected.item}"`)}
              >
                Approve
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setDecision(`Flagged "${selected.item}"`)}
              >
                Flag
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDecision(`Dismissed "${selected.item}"`)}
              >
                Dismiss
              </Button>
            </div>

            {decision && (
              <p role="status" className="text-xs font-medium text-text-link">
                {decision}
              </p>
            )}

            {selected.category === "Alerts" && (
              <div className="space-y-4 pt-2 border-t border-border-default">
                <StandardsComplianceCard checks={COMPLIANCE_CHECKS} />
                <RemediationPlanPanel steps={REMEDIATION_PLAN} showAdminActions />
              </div>
            )}
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

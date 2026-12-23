import {
  AlertCard,
  AppShell,
  ListRow,
  StatusBadge,
  WaterMap,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import { ALERTS, WATER_BODIES } from "@/frontend/data/mock-ecotrack";

export const instant = false;

export default function AdminOverviewPage() {
  const kpis = [
    { value: "98.4%", label: "Ingestion health (24h)" },
    { value: "2", label: "Offline devices (> 6h)" },
    { value: "3", label: "Open alerts" },
    { value: "4", label: "Reports awaiting review" },
  ];

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20">
        <h1 className="font-display text-3xl font-bold text-text-primary">
          Admin Overview
        </h1>

        <section
          aria-label="Admin key metrics"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6"
        >
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-lg border border-border-default bg-bg-surface p-6"
            >
              <div className="font-mono text-3xl font-bold text-text-primary">
                {kpi.value}
              </div>
              <div className="mt-1 text-sm text-text-secondary">
                {kpi.label}
              </div>
            </div>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-2">
            <h2 className="font-display text-xl font-semibold text-text-primary">
              System Surveillance &amp; Queue Status
            </h2>
            <ListRow
              title="TimescaleDB Ingestion"
              description="98.4% ingestion health · 0 dropped packets"
              trailing={<StatusBadge status="good" label="Healthy" />}
            />
            <ListRow
              title="Tier-1 ML Worker (WQI + Isolation Forest)"
              description="Scoring 28 nodes · 0.91 peak anomaly score"
              trailing={<StatusBadge status="good" label="Active" />}
            />
            <ListRow
              title="Tier-2 GenAI Core (CPCB/WHO + Remediation)"
              description="4 drafts queued for admin review"
              trailing={<StatusBadge status="info" label="Ready" />}
            />
            <ListRow
              title="Sentinel-2 Tile Sync"
              description="Last run 12 min ago · 0 errors"
              trailing={<StatusBadge status="good" label="Healthy" />}
            />
          </div>

          <div className="min-w-0 space-y-4">
            {ALERTS.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-text-primary">
              GIS Probe Deployments &amp; Regional Contamination Hotspots
            </h2>
            <span className="font-mono text-xs text-text-secondary">
              {WATER_BODIES.length} monitored zones
            </span>
          </div>
          <WaterMap
            waterBodies={WATER_BODIES}
            initialLayer="heatmap"
            className="h-[300px]"
          />
        </section>
      </div>
    </AppShell>
  );
}

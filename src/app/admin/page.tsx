import * as React from "react";
import {
  AlertCard,
  AppShell,
  ListRow,
  ListRowSkeleton,
  StatusBadge,
  WaterMap,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import { countOpenAlerts, listAlerts } from "@/backend/services/alerts";
import { listEsp32Nodes } from "@/backend/services/nodes";
import { listWaterBodies } from "@/backend/services/waterBodies";
import { pingMlService } from "@/backend/services/ml";
import { getTier2Status } from "@/backend/services/genai";

export const instant = false;

async function MlWorkerStatusRow() {
  const mlStatus = await pingMlService();
  return (
    <ListRow
      title="Tier-1 ML Worker (WQI + Isolation Forest)"
      description={
        mlStatus === "online"
          ? "FastAPI connected · WQI & Isolation Forest active"
          : mlStatus === "offline"
            ? "FastAPI sleeping or unreachable · fallback active"
            : "Fallback active · set ML_SERVICE_URL to enable FastAPI"
      }
      trailing={
        <StatusBadge
          status={
            mlStatus === "online"
              ? "good"
              : mlStatus === "offline"
                ? "warning"
                : "info"
          }
          label={
            mlStatus === "online"
              ? "Active"
              : mlStatus === "offline"
                ? "Sleeping"
                : "Fallback"
          }
        />
      }
    />
  );
}

export default async function AdminOverviewPage() {
  const [waterBodies, nodes, alerts, openAlertCount] = await Promise.all([
    listWaterBodies(),
    listEsp32Nodes(),
    listAlerts({ limit: 2 }),
    countOpenAlerts(),
  ]);
  const tier2Status = getTier2Status();
  const cdseConfigured = Boolean(
    process.env.CDSE_CLIENT_ID?.trim() && process.env.CDSE_CLIENT_SECRET?.trim()
  );

  const offlineNodes = nodes.filter((n) => n.status === "offline").length;
  const kpis = [
    { value: nodes.length > 0 ? `${Math.round(((nodes.length - offlineNodes) / nodes.length) * 100)}%` : "—", label: "Active nodes online" },
    { value: String(offlineNodes), label: "Offline devices (> 6h)" },
    { value: String(openAlertCount), label: "Open alerts" },
    { value: String(waterBodies.length), label: "Monitored water bodies" },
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
              title="Supabase Postgres Database"
              description={`${waterBodies.length} water bodies · ${nodes.length} nodes synced`}
              trailing={<StatusBadge status="good" label="Healthy" />}
            />
            <React.Suspense fallback={<ListRowSkeleton />}>
              <MlWorkerStatusRow />
            </React.Suspense>
            <ListRow
              title="Tier-2 GenAI Core (CPCB/WHO + Remediation)"
              description={
                tier2Status === "online"
                  ? "Gemini API active · deterministic CPCB/WHO limits enforced"
                  : "Rule-based fallback active · set GEMINI_API_KEY to enable Gemini"
              }
              trailing={
                <StatusBadge
                  status={tier2Status === "online" ? "good" : "info"}
                  label={tier2Status === "online" ? "Active" : "Fallback"}
                />
              }
            />
            <ListRow
              title="Sentinel-2 Tile Sync"
              description={
                cdseConfigured
                  ? "CDSE credentials configured · daily cron active"
                  : "Seeded scenes active · set CDSE_CLIENT_ID/SECRET to sync live"
              }
              trailing={
                <StatusBadge
                  status={cdseConfigured ? "good" : "info"}
                  label={cdseConfigured ? "Active" : "Seeded"}
                />
              }
            />
          </div>

          <div className="min-w-0 space-y-4">
            {alerts.slice(0, 2).map((alert) => (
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
              {waterBodies.length} monitored zones
            </span>
          </div>
          <WaterMap
            waterBodies={waterBodies}
            initialLayer="heatmap"
            className="h-[400px] md:h-[440px]"
          />
        </section>
      </div>
    </AppShell>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCard,
  AppShell,
  FilterChip,
  ListRow,
  RemediationPlanPanel,
  StandardsComplianceCard,
  StatusBadge,
} from "@/frontend/components";
import { ALERTS, COMPLIANCE_CHECKS, REMEDIATION_PLAN } from "@/frontend/data/mock-ecotrack";

export default function AlertsPage() {
  const [filter, setFilter] = React.useState<"all" | "unread" | "recovery">("all");

  return (
    <AppShell>
      <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 md:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              My Alerts
            </h1>
            <p className="mt-1 text-base text-text-secondary">
              Threshold, sudden-change, offline &amp; recovery alerts
            </p>
          </div>
          <Link
            href="/settings/notifications"
            className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
          >
            Notification settings
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
            All
          </FilterChip>
          <FilterChip active={filter === "unread"} onClick={() => setFilter("unread")}>
            Unread ({ALERTS.length})
          </FilterChip>
          <FilterChip active={filter === "recovery"} onClick={() => setFilter("recovery")}>
            Recovery
          </FilterChip>
        </div>

        {filter !== "recovery" && (
          <div className="space-y-4">
            {ALERTS.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
            <StandardsComplianceCard checks={COMPLIANCE_CHECKS} />
            <RemediationPlanPanel steps={REMEDIATION_PLAN} />
          </div>
        )}

        {filter !== "unread" && (
          <div className="rounded-lg border border-border-default bg-bg-surface">
            <ListRow
              title="Sensor node esp32-powai-n02 reconnected"
              description="Yesterday, 18:10 · Powai Lake"
              trailing={<StatusBadge status="good" label="Recovery" />}
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}

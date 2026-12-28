"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCard,
  AlertCardSkeleton,
  AppShell,
  ComplianceAndRemediationSkeleton,
  FilterChip,
  ListRow,
  ListRowSkeleton,
  RemediationPlanPanel,
  SkeletonRegion,
  StandardsComplianceCard,
  StatusBadge,
} from "@/frontend/components";
import type {
  AlertItem,
  ComplianceCheck,
  RemediationStep,
} from "@/frontend/data/mock-ecotrack";

type AlertFilter = "all" | "unread" | "recovery";

function AlertsContent() {
  const searchParams = useSearchParams();
  const rawFilter = searchParams.get("filter");
  const initialFilter: AlertFilter =
    rawFilter === "unread" || rawFilter === "recovery" ? rawFilter : "all";
  const [filter, setFilter] = React.useState<AlertFilter>(initialFilter);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (filter !== "all") params.set("filter", filter);
    else params.delete("filter");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `${window.location.pathname}?${qs}` : window.location.pathname
    );
  }, [filter]);
  const [alerts, setAlerts] = React.useState<AlertItem[]>([]);
  const [checks, setChecks] = React.useState<ComplianceCheck[]>([]);
  const [plan, setPlan] = React.useState<RemediationStep[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    fetch("/api/alerts")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setAlerts((data.alerts ?? []) as AlertItem[]);
        setChecks((data.complianceChecks ?? []) as ComplianceCheck[]);
        setPlan((data.remediationPlan ?? []) as RemediationStep[]);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = alerts.filter((a) => a.unread).length;
  const visibleAlerts =
    filter === "unread" ? alerts.filter((a) => a.unread) : alerts;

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

        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter alerts"
        >
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
            All
          </FilterChip>
          <FilterChip active={filter === "unread"} onClick={() => setFilter("unread")}>
            Unread ({unreadCount})
          </FilterChip>
          <FilterChip active={filter === "recovery"} onClick={() => setFilter("recovery")}>
            Recovery
          </FilterChip>
        </div>

        {loading ? (
          <SkeletonRegion label="Loading alerts" className="space-y-4">
            <AlertCardSkeleton />
            <AlertCardSkeleton />
            <ComplianceAndRemediationSkeleton rows={3} />
            <div className="rounded-lg border border-border-default bg-bg-surface">
              <ListRowSkeleton />
            </div>
          </SkeletonRegion>
        ) : (
          <>
            {filter !== "recovery" && (
              <div className="space-y-4">
                {visibleAlerts.map((alert) => (
                  <AlertCard key={alert.id} alert={alert} headingAs="h2" />
                ))}
                {visibleAlerts.length === 0 && (
                  <div className="rounded-lg border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
                    No active alerts matching this filter.
                  </div>
                )}
                {checks.length > 0 && (
                  <StandardsComplianceCard checks={checks} />
                )}
                {plan.length > 0 && <RemediationPlanPanel steps={plan} />}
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
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function AlertsPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-bg-page" />}>
      <AlertsContent />
    </React.Suspense>
  );
}

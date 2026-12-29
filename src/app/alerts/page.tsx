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
  TelegramJoinButton,
} from "@/frontend/components";
import type {
  AlertItem,
  ComplianceCheck,
  RemediationStep,
} from "@/frontend/data/mock-ecotrack";
import type { RecoveryAlertItem } from "@/backend/services/alerts";
import { useUserRole } from "@/frontend/context/RoleContext";
import { useI18n } from "@/i18n";

type AlertFilter = "all" | "unread" | "recovery";

function AlertsContent() {
  const { t } = useI18n();
  const { role } = useUserRole();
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
  const [recoveryAlerts, setRecoveryAlerts] = React.useState<RecoveryAlertItem[]>([]);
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
        setRecoveryAlerts((data.recoveryAlerts ?? []) as RecoveryAlertItem[]);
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

  const handleMarkRead = async (alertId: string) => {
    const res = await fetch(`/api/alerts/${encodeURIComponent(alertId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unread: false }),
    });
    if (!res.ok) return;
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, unread: false } : a))
    );
  };

  const unreadCount = alerts.filter((a) => a.unread).length;
  const visibleAlerts =
    filter === "unread" ? alerts.filter((a) => a.unread) : alerts;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              {t("alerts.title")}
            </h1>
            <p className="mt-1 text-base text-text-secondary">
              {t("alerts.subtitle")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <TelegramJoinButton variant="primary" />
            <Link
              href="/settings/notifications"
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors whitespace-nowrap"
            >
              {t("alerts.notificationSettings")}
            </Link>
          </div>
        </div>

        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={t("alerts.filterAria")}
        >
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
            {t("alerts.filterAll")}
          </FilterChip>
          <FilterChip active={filter === "unread"} onClick={() => setFilter("unread")}>
            {t("alerts.filterUnread", { count: unreadCount })}
          </FilterChip>
          <FilterChip active={filter === "recovery"} onClick={() => setFilter("recovery")}>
            {t("alerts.filterRecovery")}
          </FilterChip>
        </div>

        {loading ? (
          <SkeletonRegion label={t("alerts.loading")} className="space-y-4">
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
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    headingAs="h2"
                    onMarkRead={
                      role === "Admin" ? (id) => void handleMarkRead(id) : undefined
                    }
                  />
                ))}
                {visibleAlerts.length === 0 && (
                  <div className="rounded-lg border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
                    {t("alerts.noMatching")}
                  </div>
                )}
                {checks.length > 0 && (
                  <StandardsComplianceCard checks={checks} />
                )}
                {plan.length > 0 && <RemediationPlanPanel steps={plan} />}
              </div>
            )}

            {filter !== "unread" && (
              <div className="divide-y divide-border-default rounded-lg border border-border-default bg-bg-surface">
                {recoveryAlerts.length > 0 ? (
                  recoveryAlerts.map((rec) => (
                    <ListRow
                      key={rec.id}
                      title={rec.title}
                      description={`${rec.waterBodyName} · ${rec.timestamp} — ${rec.body}`}
                      trailing={<StatusBadge status="good" label={t("alerts.recoveryBadge")} />}
                    />
                  ))
                ) : (
                  <div className="p-5 text-sm text-text-secondary">
                    No node or water-quality recovery events logged yet. Recovery
                    alerts are recorded automatically when an offline ESP32 node
                    reconnects or a lake returns to Good status.
                  </div>
                )}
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

"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCard,
  AlertCardSkeleton,
  AppShell,
  LakeCard,
  LakeCardSkeleton,
  ReportCard,
  ReportCardSkeleton,
  SkeletonRegion,
} from "@/frontend/components";
import { useUserRole } from "@/frontend/context/RoleContext";
import { useI18n } from "@/i18n";
import type {
  AlertItem,
  ReportSummary,
  WaterBody,
} from "@/frontend/data/mock-ecotrack";

export default function DashboardPage() {
  const { profile } = useUserRole();
  const { t } = useI18n();
  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [followedIds, setFollowedIds] = React.useState<string[]>([]);
  const [alerts, setAlerts] = React.useState<AlertItem[]>([]);
  const [reports, setReports] = React.useState<ReportSummary[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const reqs = [
      fetch("/api/water-bodies").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/alerts").then((r) => (r.ok ? r.json() : { alerts: [] })),
      fetch("/api/reports").then((r) => (r.ok ? r.json() : { items: [] })),
      profile
        ? fetch("/api/follows").then((r) => (r.ok ? r.json() : { items: [] }))
        : Promise.resolve({ items: [] }),
    ];

    Promise.all(reqs)
      .then(([wbRes, alertRes, repRes, followRes]) => {
        if (!active) return;
        setWaterBodies((wbRes.items ?? []) as WaterBody[]);
        setAlerts((alertRes.alerts ?? []) as AlertItem[]);
        setReports((repRes.items ?? []) as ReportSummary[]);
        setFollowedIds(
          ((followRes.items ?? []) as { water_body_id: string }[]).map(
            (f) => f.water_body_id
          )
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profile]);

  const followed =
    followedIds.length > 0
      ? waterBodies.filter((wb) => followedIds.includes(wb.id))
      : waterBodies.slice(0, 2);

  const visibleAlerts = React.useMemo(() => {
    if (followedIds.length === 0) return alerts.slice(0, 3);
    const followedSlugs = new Set(
      waterBodies.filter((wb) => followedIds.includes(wb.id)).map((wb) => wb.slug)
    );
    const scoped = alerts.filter((a) => followedSlugs.has(a.waterBodySlug));
    return scoped.slice(0, 4);
  }, [alerts, followedIds, waterBodies]);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
          <div className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-display text-3xl font-bold text-text-primary">
                {t("dashboard.title")}
              </h1>
              <Link
                href="/explore"
                className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
              >
                {t("dashboard.addLake")}
              </Link>
            </div>

            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-text-primary">
                {followedIds.length > 0
                  ? t("dashboard.followedTitle")
                  : t("dashboard.featuredTitle")}
              </h2>
              {loading ? (
                <SkeletonRegion
                  label={t("dashboard.loadingWaterBodies")}
                  className="grid gap-6 sm:grid-cols-2"
                >
                  <LakeCardSkeleton variant="elevated" />
                  <LakeCardSkeleton />
                </SkeletonRegion>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2">
                  {followed.map((wb, idx) => (
                    <LakeCard
                      key={wb.id}
                      waterBody={wb}
                      variant={idx === 0 ? "elevated" : "default"}
                    />
                  ))}
                </div>
              )}
            </section>

            {loading ? (
              <section className="space-y-4">
                <h2 className="font-display text-xl font-semibold text-text-primary">
                  {t("dashboard.savedReports")}
                </h2>
                <ReportCardSkeleton />
              </section>
            ) : (
              reports[0] && (
                <section className="space-y-4">
                  <h2 className="font-display text-xl font-semibold text-text-primary">
                    {t("dashboard.savedReports")}
                  </h2>
                  <ReportCard report={reports[0]} />
                </section>
              )
            )}
          </div>

          <aside className="min-w-0 h-fit rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-text-primary">
                {t("dashboard.myAlerts")}
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                {t("dashboard.alertsSubtitle")}
              </p>
            </div>

            <div className="space-y-3">
              {loading ? (
                <SkeletonRegion label={t("dashboard.loadingAlerts")} className="space-y-3">
                  <AlertCardSkeleton />
                  <AlertCardSkeleton />
                </SkeletonRegion>
              ) : (
                <>
                  {visibleAlerts.map((alert) => (
                    <AlertCard key={alert.id} alert={alert} />
                  ))}
                  {visibleAlerts.length === 0 && (
                    <p className="text-sm text-text-secondary">{t("dashboard.noActiveAlerts")}</p>
                  )}
                </>
              )}
            </div>

            <Link
              href="/settings/notifications"
              className="inline-flex h-[42px] w-full items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
            >
              {t("dashboard.notificationSettings")}
            </Link>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

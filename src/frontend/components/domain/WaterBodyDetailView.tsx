"use client";

import Link from "next/link";
import {
  AlertCard,
  AppShell,
  ChartCard,
  DataModeBadge,
  DownloadLakeReportButton,
  FollowModal,
  FreshnessChip,
  ListRow,
  OpticalTrendCard,
  ReadingCard,
  RemediationPlanPanel,
  ReportCard,
  SourceTag,
  StandardsComplianceCard,
  StatusBadge,
  WQIBadge,
} from "@/frontend/components";
import type {
  AlertItem,
  ComplianceCheck,
  RemediationStep,
  ReportSummary,
  WaterBody,
} from "@/frontend/data/mock-ecotrack";
import type { SatelliteTrendPoint } from "@/backend/services/satellite";
import { useI18n } from "@/i18n";

export function WaterBodyDetailView({
  wb,
  alerts,
  complianceChecks,
  remediationSteps,
  latestReport,
  satelliteSeries = [],
}: {
  wb: WaterBody;
  alerts: AlertItem[];
  complianceChecks: ComplianceCheck[];
  remediationSteps: RemediationStep[];
  latestReport?: ReportSummary;
  satelliteSeries?: SatelliteTrendPoint[];
}) {
  const { t, tEnum, tTimeLabel } = useI18n();
  const relatedAlert = alerts[0];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-10 px-4 py-8 md:px-6 xl:px-20">
        {/* Breadcrumb */}
        <nav aria-label={t("waterBody.breadcrumbAria")} className="text-sm text-text-secondary">
          <Link href="/" className="text-text-link underline underline-offset-2 hover:text-text-primary">
            {t("nav.home")}
          </Link>{" "}
          /{" "}
          <Link href="/explore" className="text-text-link underline underline-offset-2 hover:text-text-primary">
            {t("nav.explore")}
          </Link>{" "}
          / <span className="text-text-primary">{wb.name}</span>
        </nav>

        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-text-primary md:text-4xl">
              {wb.name}
            </h1>
            <p className="text-sm text-text-secondary">
              {tEnum("waterType", wb.type)} · {wb.location}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={wb.status} />
              {wb.wqi > 0 && wb.status !== "nodata" && (
                <WQIBadge score={wb.wqi} showLabel />
              )}
              <FreshnessChip freshness={wb.freshness} />
              <SourceTag>{wb.sourceType}</SourceTag>
              <DataModeBadge mode={wb.dataMode} />
            </div>
            <p className="text-xs text-text-secondary">
              {t("common.updated", { time: tTimeLabel(wb.updatedAt) })} ·{" "}
              <Link href="/methods" className="text-text-link hover:underline">
                {t("waterBody.howDecided")}
              </Link>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FollowModal waterBodyId={wb.id} waterBodyName={wb.name} />
            <DownloadLakeReportButton
              slug={wb.slug}
              range="30d"
              label={t("common.downloadPdf")}
              variant="secondary"
            />
            <Link
              href="/analytics"
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-border-strong bg-bg-surface px-4 text-sm font-medium text-text-primary hover:bg-bg-subtle transition-colors"
            >
              {t("waterBody.compareInAnalytics")}
            </Link>
            <Link
              href="/sensors"
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-border-strong bg-bg-surface px-4 text-sm font-medium text-text-primary hover:bg-bg-subtle transition-colors"
            >
              {t("waterBody.sensorStatus")}
            </Link>
            <Link
              href="/report-issue"
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-border-strong bg-bg-surface px-4 text-sm font-medium text-text-primary hover:bg-bg-subtle transition-colors"
            >
              {t("waterBody.reportAnIssue")}
            </Link>
          </div>
        </header>

        {/* Readings + Alert */}
        {wb.readings.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-text-primary">
              {t("waterBody.latestReadings")}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {wb.readings.map((reading) => (
                <ReadingCard key={reading.parameter} reading={reading} />
              ))}
              <div className="rounded-lg border border-border-default bg-bg-surface p-6">
                <div className="text-xs font-medium uppercase tracking-[0.5px] text-text-secondary">
                  {t("waterBody.wqiAnomalyTitle")}
                </div>
                <div className="mt-1 font-mono text-[28px] font-bold leading-[1.2] text-text-primary">
                  {wb.wqi}
                  <span className="text-sm font-normal text-text-secondary">
                    /100
                  </span>
                </div>
                <div className="mt-2 font-mono text-xs text-text-link">
                  {relatedAlert?.mlAnomaly
                    ? `${relatedAlert.mlAnomaly.model}: ${relatedAlert.mlAnomaly.score}`
                    : t("waterBody.normalAnomaly")}
                </div>
              </div>
            </div>
            {relatedAlert && (
              <div className="space-y-4">
                <AlertCard alert={relatedAlert} />
                <div className="grid gap-6 lg:grid-cols-2">
                  {complianceChecks.length > 0 && (
                    <StandardsComplianceCard checks={complianceChecks} />
                  )}
                  {remediationSteps.length > 0 && (
                    <RemediationPlanPanel steps={remediationSteps} />
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Trends + Satellite */}
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            {wb.sourceType === "Satellite only" ? (
              <OpticalTrendCard
                series={satelliteSeries}
                waterBodyName={wb.name}
                title="Sentinel-2 Optical Trends"
              />
            ) : (
              <>
                <ChartCard title={t("waterBody.trends")} waterBodySlug={wb.slug} />
                {satelliteSeries.length >= 2 && (
                  <OpticalTrendCard
                    series={satelliteSeries}
                    waterBodyName={wb.name}
                    title="Satellite Optical Context"
                  />
                )}
              </>
            )}
          </div>

          <div className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                {t("waterBody.satelliteObservation")}
              </h2>
              <Link
                href="/satellite"
                className="text-xs font-medium text-text-link hover:underline"
              >
                {t("waterBody.openExplorer")}
              </Link>
            </div>
            {wb.satellite.previewImageUrl ? (
              <Link
                href="/satellite"
                className="block overflow-hidden rounded-lg border border-border-default bg-bg-subtle"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={wb.satellite.previewImageUrl}
                  alt={`${wb.name} latest Sentinel-2 satellite pass`}
                  className="aspect-[16/10] w-full object-contain"
                />
              </Link>
            ) : (
              <Link
                href="/satellite"
                className="flex h-28 items-center justify-center rounded-lg border border-dashed border-border-default bg-bg-subtle/60 px-4 text-center text-xs text-text-secondary hover:border-text-primary transition-colors"
              >
                No Sentinel-2 overlay synced yet — open Satellite Explorer
              </Link>
            )}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">{t("common.acquired")}</span>
                <span className="font-medium">{tTimeLabel(wb.satellite.acquiredAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">{t("common.waterExtent")}</span>
                <span className="font-mono font-medium">
                  {wb.satellite.waterExtentHa}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">{t("common.cloudCover")}</span>
                <span className="font-mono font-medium">
                  {wb.satellite.cloudCoverPct}%
                </span>
              </div>
            </div>
            <p className="text-xs text-text-secondary">
              {t("waterBody.satelliteDisclaimer")}
            </p>
          </div>
        </section>

        {/* Timeline & Report */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-2">
            <h2 className="font-display text-xl font-semibold text-text-primary">
              {t("waterBody.healthTimeline")}
            </h2>
            {alerts.length > 0 ? (
              alerts.map((a) => (
                <ListRow
                  key={a.id}
                  title={a.title}
                  description={tTimeLabel(a.timestamp)}
                />
              ))
            ) : (
              <ListRow
                title={t("waterBody.noRecentAlerts")}
                description={tTimeLabel(wb.updatedAt)}
              />
            )}
            <ListRow
              title={t("waterBody.latestSatelliteProcessed")}
              description={tTimeLabel(wb.satellite.acquiredAt)}
            />
          </div>

          {latestReport && (
            <div className="min-w-0 space-y-4">
              <h2 className="font-display text-xl font-semibold text-text-primary">
                {t("waterBody.latestReport")}
              </h2>
              <ReportCard report={latestReport} />
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

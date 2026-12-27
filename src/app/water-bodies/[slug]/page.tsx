import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCard,
  AppShell,
  ChartCard,
  DownloadLakeReportButton,
  FollowModal,
  FreshnessChip,
  ListRow,
  ReadingCard,
  RemediationPlanPanel,
  ReportCard,
  SourceTag,
  StandardsComplianceCard,
  StatusBadge,
  WQIBadge,
} from "@/frontend/components";
import { getWaterBodyBySlug } from "@/backend/services/waterBodies";
import {
  getLatestRemediationSteps,
  listAlerts,
  listComplianceChecks,
} from "@/backend/services/alerts";
import { listPublishedReports } from "@/backend/services/reports";

export const instant = false;

export default async function WaterBodyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const wb = await getWaterBodyBySlug(slug);
  if (!wb) notFound();

  const [alerts, reports] = await Promise.all([
    listAlerts({ waterBodyId: wb.id, limit: 3 }),
    listPublishedReports(),
  ]);

  const relatedAlert = alerts[0];
  const [complianceChecks, remediationSteps] = relatedAlert
    ? await Promise.all([
        listComplianceChecks(relatedAlert.id),
        getLatestRemediationSteps(relatedAlert.id),
      ])
    : [[], []];
  const latestReport =
    reports.find((r) => r.waterBodyName === wb.name) ?? reports[0];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-10 px-4 py-8 md:px-6 xl:px-20">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-sm text-text-secondary">
          <Link href="/" className="text-text-link underline underline-offset-2 hover:text-text-primary">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/explore" className="text-text-link underline underline-offset-2 hover:text-text-primary">
            Explore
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
              {wb.type} · {wb.location}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={wb.status} />
              <WQIBadge score={wb.wqi} showLabel />
              <FreshnessChip freshness={wb.freshness} />
              <SourceTag>{wb.sourceType}</SourceTag>
            </div>
            <p className="text-xs text-text-secondary">
              Updated {wb.updatedAt} ·{" "}
              <Link href="/methods" className="text-text-link hover:underline">
                How is this decided?
              </Link>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FollowModal waterBodyId={wb.id} waterBodyName={wb.name} />
            <DownloadLakeReportButton
              slug={wb.slug}
              range="30d"
              label="Download PDF"
              variant="secondary"
            />
            <Link
              href="/analytics"
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-border-strong bg-bg-surface px-4 text-sm font-medium text-text-primary hover:bg-bg-subtle transition-colors"
            >
              Compare in Analytics
            </Link>
            <Link
              href="/sensors"
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-border-strong bg-bg-surface px-4 text-sm font-medium text-text-primary hover:bg-bg-subtle transition-colors"
            >
              Sensor status
            </Link>
            <Link
              href="/report-issue"
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-border-strong bg-bg-surface px-4 text-sm font-medium text-text-primary hover:bg-bg-subtle transition-colors"
            >
              Report an issue
            </Link>
          </div>
        </header>

        {/* Readings + Alert */}
        {wb.readings.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-text-primary">
              Latest readings
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {wb.readings.map((reading) => (
                <ReadingCard key={reading.parameter} reading={reading} />
              ))}
              <div className="rounded-lg border border-border-default bg-bg-surface p-6">
                <div className="text-xs font-medium uppercase tracking-[0.5px] text-text-secondary">
                  WQI &amp; Anomaly Status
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
                    : "Isolation Forest: Normal"}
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
          <div className="min-w-0 lg:col-span-2">
            <ChartCard title="Trends" waterBodySlug={wb.slug} />
          </div>

          <div className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Satellite observation
              </h2>
              <Link
                href="/satellite"
                className="text-xs font-medium text-text-link hover:underline"
              >
                Open explorer
              </Link>
            </div>
            <div className="h-28 rounded-lg bg-map-water/70" aria-hidden />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">Acquired</span>
                <span className="font-medium">{wb.satellite.acquiredAt}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Water extent</span>
                <span className="font-mono font-medium">
                  {wb.satellite.waterExtentHa}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Cloud cover</span>
                <span className="font-mono font-medium">
                  {wb.satellite.cloudCoverPct}%
                </span>
              </div>
            </div>
            <p className="text-xs text-text-secondary">
              Satellite indices are derived indicators, not direct measurements
              of TDS or turbidity.
            </p>
          </div>
        </section>

        {/* Timeline & Report */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-2">
            <h2 className="font-display text-xl font-semibold text-text-primary">
              Health timeline
            </h2>
            {alerts.length > 0 ? (
              alerts.map((a) => (
                <ListRow
                  key={a.id}
                  title={a.title}
                  description={a.timestamp}
                />
              ))
            ) : (
              <ListRow
                title="No recent anomaly alerts"
                description={wb.updatedAt}
              />
            )}
            <ListRow
              title="Latest Sentinel-2 observation processed"
              description={wb.satellite.acquiredAt}
            />
          </div>

          {latestReport && (
            <div className="min-w-0 space-y-4">
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Latest report
              </h2>
              <ReportCard report={latestReport} />
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

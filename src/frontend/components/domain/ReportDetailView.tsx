"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { AppShell, ChartCard, ReadingCard } from "@/frontend/components";
import { ReportActions } from "@/frontend/components/domain/ReportActions";
import type { ReportDetail } from "@/backend/services/reports";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export function ReportDetailView({
  report,
  lake,
}: {
  report: ReportDetail;
  lake?: WaterBody;
}) {
  const { t, tTimeLabel } = useI18n();

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:gap-12">
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <nav aria-label={t("waterBody.breadcrumbAria")} className="text-sm text-text-secondary">
              <Link href="/" className="text-text-link hover:underline">
                {t("nav.home")}
              </Link>{" "}
              /{" "}
              <Link href="/reports" className="text-text-link hover:underline">
                {t("nav.reports")}
              </Link>{" "}
              / <span className="text-text-primary">{report.waterBodyName}</span>
            </nav>

            <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
              <h2 className="font-display text-base font-medium text-text-primary">
                {t("reports.contents")}
              </h2>
              <nav aria-label={t("reports.sectionsAria")}>
                <ul className="space-y-2 text-sm text-text-secondary">
                  <li>
                    <a
                      href="#executive-summary"
                      className="text-text-link hover:underline"
                    >
                      {t("reports.sec1")}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#sensor-readings"
                      className="hover:text-text-link hover:underline"
                    >
                      {t("reports.sec2")}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#satellite-extent"
                      className="hover:text-text-link hover:underline"
                    >
                      {t("reports.sec3")}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#methodology-verification"
                      className="hover:text-text-link hover:underline"
                    >
                      {t("reports.sec4")}
                    </a>
                  </li>
                </ul>
              </nav>
            </div>

            <ReportActions title={report.title} waterBodySlug={lake?.slug} />
          </aside>

          <article className="rounded-lg border border-border-default bg-bg-surface p-6 md:p-8 space-y-8">
            <section id="executive-summary" className="scroll-mt-24 space-y-4">
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-bold text-text-primary sm:text-3xl">
                  {report.title}
                </h1>
                <p className="text-sm text-text-secondary">
                  {tTimeLabel(report.periodLabel)} · {tTimeLabel(report.publishedAt)}
                  {lake ? (
                    <>
                      {" · "}
                      <Link
                        href={`/water-bodies/${lake.slug}`}
                        className="text-text-link hover:underline"
                      >
                        {t("reports.viewLake", { name: lake.name })}
                      </Link>
                    </>
                  ) : null}
                </p>
                {report.verifiedBySystem && (
                  <p className="inline-flex items-center gap-1.5 text-sm font-medium text-status-good-fg">
                    <Check className="h-4 w-4" aria-hidden />
                    <span>{t("cards.aiVerified")}</span>
                  </p>
                )}
              </div>

              <p className="text-lg leading-relaxed text-text-primary">
                {report.contentMd || report.summary}
              </p>
            </section>

            <section
              id="sensor-readings"
              className="scroll-mt-24 space-y-4 border-t border-border-default pt-6"
            >
              <h2 className="font-display text-xl font-semibold text-text-primary">
                {t("reports.sensorReadingsHeading")}
              </h2>
              {lake && lake.readings.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-3">
                  {lake.readings.map((r) => (
                    <ReadingCard key={r.parameter} reading={r} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-secondary">
                  {t("reports.noReadings")}
                </p>
              )}

              <ChartCard
                title={t("reports.trendTitle")}
                waterBodySlug={lake?.slug}
              />
            </section>

            <section
              id="satellite-extent"
              className="scroll-mt-24 space-y-3 border-t border-border-default pt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-text-primary">
                  {t("reports.satelliteHeading")}
                </h2>
                <Link
                  href="/satellite"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  {t("reports.openSatelliteView")}
                </Link>
              </div>
              {lake ? (
                <dl className="grid gap-4 rounded-lg border border-border-default bg-bg-page p-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-text-secondary">{t("common.acquired")}</dt>
                    <dd className="mt-1 font-medium text-text-primary">
                      {tTimeLabel(lake.satellite.acquiredAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">{t("common.waterExtent")}</dt>
                    <dd className="mt-1 font-mono font-medium text-text-primary">
                      {lake.satellite.waterExtentHa}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">{t("common.cloudCover")}</dt>
                    <dd className="mt-1 font-mono font-medium text-text-primary">
                      {lake.satellite.cloudCoverPct}%
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-text-secondary">
                  {t("reports.noSatellite")}
                </p>
              )}
            </section>

            <section
              id="methodology-verification"
              className="scroll-mt-24 space-y-3 border-t border-border-default pt-6"
            >
              <h2 className="font-display text-xl font-semibold text-text-primary">
                {t("reports.methodologyHeading")}
              </h2>
              <p className="text-sm leading-relaxed text-text-secondary">
                {report.verifiedBySystem
                  ? t("reports.methodologyVerified")
                  : t("reports.methodologyDefault")}
              </p>
              <Link
                href="/methods"
                className="inline-flex text-sm font-medium text-text-link hover:underline"
              >
                {t("reports.readMethods")}
              </Link>
            </section>
          </article>
        </div>
      </div>
    </AppShell>
  );
}

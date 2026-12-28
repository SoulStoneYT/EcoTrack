"use client";

import {
  AppShell,
  ReportCard,
  ReportGeneratorCard,
} from "@/frontend/components";
import type { ReportLakeOption } from "@/frontend/components/domain/ReportGeneratorCard";
import type { ReportSummary } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export function ReportsArchiveView({
  reports,
  lakeOptions,
}: {
  reports: ReportSummary[];
  lakeOptions: ReportLakeOption[];
}) {
  const { t } = useI18n();

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            {t("reports.title")}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {t("reports.subtitle")}
          </p>
        </div>

        <ReportGeneratorCard waterBodies={lakeOptions} />

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            {t("reports.publishedHeading")}
          </h2>
          {reports.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2">
              {reports.map((rep) => (
                <ReportCard key={rep.id} report={rep} />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
              {t("reports.noPublished")}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

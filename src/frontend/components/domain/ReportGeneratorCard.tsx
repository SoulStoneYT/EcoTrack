"use client";

import * as React from "react";
import { ChevronDown, FileText } from "lucide-react";
import {
  DownloadLakeReportButton,
  type PdfRangeOption,
} from "@/frontend/components/domain/DownloadLakeReportButton";
import { useI18n } from "@/i18n";

export interface ReportLakeOption {
  slug: string;
  name: string;
  wqi: number;
  location: string;
}

/**
 * On-demand PDF report builder card for `/reports` allowing users to generate
 * and download an AI-summarized PDF report for any monitored water body anytime.
 */
export function ReportGeneratorCard({
  waterBodies,
}: {
  waterBodies: ReportLakeOption[];
}) {
  const { t } = useI18n();
  const [slug, setSlug] = React.useState(waterBodies[0]?.slug ?? "");
  const [range, setRange] = React.useState<PdfRangeOption>("30d");
  const [error, setError] = React.useState<string | null>(null);

  if (waterBodies.length === 0) return null;

  return (
    <section className="rounded-xl border border-border-default bg-bg-surface p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-bg-subtle text-text-link">
          <FileText className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-text-primary">
            {t("reports.generatorTitle")}
          </h2>
          <p className="text-sm text-text-secondary">
            {t("reports.generatorSubtitle")}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-[0.5px] text-text-secondary">
            {t("reports.waterBodyLabel")}
          </span>
          <div className="relative">
            <select
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setError(null);
              }}
              className="h-[42px] w-full appearance-none rounded-lg border border-border-default bg-bg-page pl-3 pr-9 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-text-primary"
            >
              {waterBodies.map((wb) => (
                <option key={wb.slug} value={wb.slug}>
                  {wb.name} — {wb.location}
                  {wb.wqi > 0 ? ` (WQI ${wb.wqi})` : ""}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden
            />
          </div>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-[0.5px] text-text-secondary">
            {t("reports.timeRangeLabel")}
          </span>
          <div className="relative">
            <select
              value={range}
              onChange={(e) => {
                setRange(e.target.value as PdfRangeOption);
                setError(null);
              }}
              className="h-[42px] w-full appearance-none rounded-lg border border-border-default bg-bg-page pl-3 pr-9 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-text-primary"
            >
              <option value="7d">{t("reports.range7d")}</option>
              <option value="30d">{t("reports.range30d")}</option>
              <option value="90d">{t("reports.range90d")}</option>
              <option value="6mo">{t("reports.range6mo")}</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
              aria-hidden
            />
          </div>
        </label>

        <DownloadLakeReportButton
          slug={slug}
          range={range}
          variant="primary"
          label={t("common.downloadPdf")}
          onError={(msg) => setError(msg)}
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-status-critical-fg">
          {error}
        </p>
      )}
    </section>
  );
}

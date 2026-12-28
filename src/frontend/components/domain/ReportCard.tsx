"use client";

import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import type { ReportSummary } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export function ReportCard({
  report,
  href,
}: {
  report: ReportSummary;
  href?: string;
}) {
  const { t, tTimeLabel } = useI18n();
  const targetHref = href ?? `/reports/${report.slug}`;

  return (
    <article className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
      <div className="text-xs font-medium text-text-secondary">
        {tTimeLabel(report.periodLabel)}
      </div>
      <h3 className="font-display text-xl font-semibold text-text-primary">
        {report.title}
      </h3>
      <p className="text-sm text-text-secondary leading-relaxed">
        {report.summary}
      </p>
      {report.verifiedBySystem && (
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-text-link">
          <Check className="h-3.5 w-3.5" aria-hidden />
          <span>{t("cards.aiVerified")}</span>
        </p>
      )}
      <div>
        <Link
          href={targetHref}
          className="inline-flex items-center text-sm font-medium text-text-primary hover:text-text-link transition-colors"
        >
          {t("cards.readReport")}
        </Link>
      </div>
    </article>
  );
}

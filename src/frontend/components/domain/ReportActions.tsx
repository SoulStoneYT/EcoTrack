"use client";

import * as React from "react";
import { Button } from "@/frontend/components/ui/Button";
import {
  DownloadLakeReportButton,
  type PdfRangeOption,
} from "@/frontend/components/domain/DownloadLakeReportButton";
import { useI18n } from "@/i18n";

export function ReportActions({
  title,
  waterBodySlug,
  defaultRange = "30d",
}: {
  title: string;
  waterBodySlug?: string;
  defaultRange?: PdfRangeOption;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = React.useState(false);
  const [range, setRange] = React.useState<PdfRangeOption>(defaultRange);
  const [error, setError] = React.useState<string | null>(null);

  const handleShare = async () => {
    try {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }
  };

  return (
    <div className="flex flex-col gap-2.5 print:hidden">
      {waterBodySlug && (
        <div className="flex items-center gap-1.5">
          {(["7d", "30d", "90d", "6mo"] as PdfRangeOption[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={[
                "flex-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors cursor-pointer",
                range === r
                  ? "border-text-primary bg-text-primary text-bg-surface"
                  : "border-border-default bg-bg-surface text-text-secondary hover:text-text-primary",
              ].join(" ")}
            >
              {r}
            </button>
          ))}
        </div>
      )}

      {waterBodySlug ? (
        <DownloadLakeReportButton
          slug={waterBodySlug}
          range={range}
          variant="primary"
          fullWidth
          label={t("common.downloadPdf")}
          onError={(msg) => setError(msg)}
        />
      ) : null}

      <Button variant="secondary" fullWidth onClick={() => void handleShare()}>
        {copied ? t("reports.linkCopied") : t("reports.shareReport")}
      </Button>

      {error && (
        <p role="alert" className="text-xs font-medium text-status-critical-fg">
          {error}
        </p>
      )}
    </div>
  );
}

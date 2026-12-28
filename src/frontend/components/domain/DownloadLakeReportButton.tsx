"use client";

import * as React from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/frontend/components/ui/Button";
import { useI18n } from "@/i18n";

export type PdfRangeOption = "7d" | "30d" | "90d" | "6mo";

export interface DownloadLakeReportButtonProps {
  slug: string;
  range?: PdfRangeOption;
  label?: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
  onError?: (msg: string) => void;
}

/**
 * Triggers a direct binary PDF download from `/api/reports/generate`
 * (real standalone PDF with AI summary, vector charts, compliance & readings tables).
 */
export function DownloadLakeReportButton({
  slug,
  range = "30d",
  label,
  variant = "secondary",
  size = "md",
  fullWidth = false,
  className = "",
  onError,
}: DownloadLakeReportButtonProps) {
  const { t } = useI18n();
  const [loading, setLoading] = React.useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/reports/generate?slug=${encodeURIComponent(slug)}&range=${encodeURIComponent(range)}`
      );
      if (!res.ok) {
        let message = t("reports.pdfFailed");
        try {
          const err = (await res.json()) as { error?: string };
          if (err.error) message = err.error;
        } catch {
          // ignore json parse error
        }
        onError?.(message);
        return;
      }

      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") ?? "";
      const match = cd.match(/filename="([^"]+)"/i);
      const filename = match?.[1] ?? `ecotrack-${slug}-${range}-report.pdf`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      onError?.(t("reports.pdfNetworkError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      disabled={loading || !slug}
      onClick={() => void handleDownload()}
      className={className}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <Download className="h-4 w-4" aria-hidden />
      )}
      <span>{loading ? t("common.generatingPdf") : (label ?? t("common.downloadPdfReport"))}</span>
    </Button>
  );
}

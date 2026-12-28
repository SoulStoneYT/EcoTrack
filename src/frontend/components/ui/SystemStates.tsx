"use client";

import * as React from "react";
import { AlertCircle, Inbox, WifiOff } from "lucide-react";
import { Button } from "@/frontend/components/ui/Button";
import { useI18n } from "@/i18n";

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border-default bg-bg-surface px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-subtle text-text-secondary">
        <Inbox className="h-6 w-6" aria-hidden />
      </div>
      <h2 className="mt-4 font-display text-lg font-semibold text-text-primary">
        {title ?? t("states.emptyTitle")}
      </h2>
      <p className="mt-1 max-w-sm text-sm text-text-secondary">
        {description ?? t("states.emptyDesc")}
      </p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t("common.loadingContent")}
      className="space-y-3 rounded-lg border border-border-default bg-bg-surface p-6"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="space-y-2" aria-hidden="true">
          <div className="skeleton-shimmer h-4 w-1/3 rounded" />
          <div className="skeleton-shimmer h-3 w-2/3 rounded" />
        </div>
      ))}
      <span className="sr-only">{t("common.loading")}</span>
    </div>
  );
}

export function ErrorBanner({
  title,
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-status-critical-fg bg-status-critical-bg p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-status-critical-fg"
          aria-hidden
        />
        <div>
          <h2 className="text-sm font-medium text-status-critical-fg">
            {title ?? t("states.errorTitle")}
          </h2>
          <p className="text-xs text-text-primary">
            {message ?? t("states.errorMsg")}
          </p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

export function OfflineBanner({
  message,
}: {
  message?: string;
}) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-lg border border-border-default bg-bg-subtle px-4 py-3 text-xs text-text-secondary"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
      <span>{message ?? t("states.offlineMsg")}</span>
    </div>
  );
}

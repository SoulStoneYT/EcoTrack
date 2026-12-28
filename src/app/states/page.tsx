"use client";

import * as React from "react";
import {
  AppShell,
  DataTableSkeleton,
  EmptyState,
  ErrorBanner,
  LakeCardSkeleton,
  LoadingSkeleton,
  OfflineBanner,
  StatCardSkeleton,
} from "@/frontend/components";
import { useI18n } from "@/i18n";

export default function SystemStatesPage() {
  const { t } = useI18n();
  const [retried, setRetried] = React.useState(false);

  return (
    <AppShell>
      <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 md:px-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            {t("states.title")}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {t("states.subtitle")}
          </p>
        </div>

        <OfflineBanner />

        <ErrorBanner
          onRetry={() => setRetried(true)}
          message={
            retried ? t("states.retryingMsg") : t("states.errorMsg")
          }
        />

        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-text-primary">
            {t("states.skeletonHeading")}
          </h2>
          <LoadingSkeleton rows={3} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <LakeCardSkeleton />
            <LakeCardSkeleton variant="elevated" />
          </div>
          <DataTableSkeleton columns={4} rows={3} label={t("states.skeletonHeading")} />
        </section>

        <EmptyState
          actionLabel={t("states.resetFilters")}
          onAction={() => setRetried(false)}
        />
      </div>
    </AppShell>
  );
}

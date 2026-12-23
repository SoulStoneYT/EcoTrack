"use client";

import * as React from "react";
import {
  AppShell,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  OfflineBanner,
} from "@/frontend/components";

export default function SystemStatesPage() {
  const [retried, setRetried] = React.useState(false);

  return (
    <AppShell>
      <div className="mx-auto max-w-[720px] space-y-6 px-4 py-8 md:px-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            System States
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            Reference states for offline mode, API errors, loading skeletons,
            and empty results.
          </p>
        </div>

        <OfflineBanner />

        <ErrorBanner
          onRetry={() => setRetried(true)}
          message={
            retried
              ? "Retrying connection to sensor ingestion API..."
              : "Showing the latest cached data. Retry in a few seconds."
          }
        />

        <LoadingSkeleton rows={3} />

        <EmptyState
          actionLabel="Reset filters"
          onAction={() => setRetried(false)}
        />
      </div>
    </AppShell>
  );
}

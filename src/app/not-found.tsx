"use client";

import Link from "next/link";
import { AppShell } from "@/frontend/components";
import { useI18n } from "@/i18n";

export default function NotFound() {
  const { t } = useI18n();

  return (
    <AppShell>
      <div className="mx-auto flex max-w-[640px] flex-col items-center justify-center px-4 py-20 text-center">
        <span className="font-mono text-sm font-bold text-text-link">404</span>
        <h1 className="mt-2 font-display text-3xl font-bold text-text-primary">
          {t("states.notFoundTitle")}
        </h1>
        <p className="mt-2 text-base text-text-secondary">
          {t("states.notFoundDesc")}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
          >
            {t("common.backToHome")}
          </Link>
          <Link
            href="/explore"
            className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
          >
            {t("home.exploreMap")}
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

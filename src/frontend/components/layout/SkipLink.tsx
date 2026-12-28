"use client";

import { useI18n } from "@/i18n";

export function SkipLink() {
  const { t } = useI18n();
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-text-on-brand focus:shadow-lg"
    >
      {t("common.skipToContent")}
    </a>
  );
}

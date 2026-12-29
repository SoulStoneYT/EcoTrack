"use client";

import Link from "next/link";
import { AppShell } from "@/frontend/components";
import { useI18n } from "@/i18n";

export default function PrivacyPage() {
  const { t } = useI18n();

  const essentialCookies = [
    {
      name: "Supabase Auth (sb-*)",
      purpose: t("privacy.sbPurpose"),
      duration: t("privacy.sbDuration"),
    },
    {
      name: "ecotrack-theme",
      purpose: t("privacy.themePurpose"),
      duration: t("privacy.oneYear"),
    },
    {
      name: "ecotrack-locale",
      purpose: t("privacy.localePurpose"),
      duration: t("privacy.oneYear"),
    },
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-text-primary">
            {t("privacy.title")}
          </h1>
          <p className="text-base text-text-secondary">
            {t("privacy.subtitle")}
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            {t("privacy.cookiesHeading")}
          </h2>
          <div className="divide-y divide-border-default rounded-lg border border-border-default bg-bg-surface">
            {essentialCookies.map((cookie) => (
              <div
                key={cookie.name}
                className="flex flex-col gap-2 p-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <div className="space-y-1">
                  <h3 className="font-mono text-sm font-bold text-text-primary">
                    {cookie.name}
                  </h3>
                  <p className="text-sm text-text-secondary">{cookie.purpose}</p>
                </div>
                <span className="shrink-0 text-xs text-text-secondary">
                  {cookie.duration}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-lg border border-border-default bg-bg-surface p-6">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            {t("privacy.analyticsHeading")}
          </h2>
          <p className="text-sm leading-relaxed text-text-secondary">
            {t("privacy.analyticsBody")}
          </p>
        </section>

        <section className="space-y-3 rounded-lg border border-border-default bg-bg-surface p-6">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            {t("privacy.disclaimerHeading")}
          </h2>
          <p className="text-sm leading-relaxed text-text-secondary">
            {t("privacy.disclaimerBody")}
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-sm font-medium">
            <Link
              href="/methods"
              className="text-text-link underline underline-offset-2 hover:text-text-primary"
            >
              {t("privacy.methodsLink")}
            </Link>
            <Link
              href="/account"
              className="text-text-link underline underline-offset-2 hover:text-text-primary"
            >
              {t("privacy.manageAccountLink")}
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

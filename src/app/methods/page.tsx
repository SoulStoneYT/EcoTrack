"use client";

import { AppShell, StatusBadge } from "@/frontend/components";
import type { WaterStatus } from "@/frontend/data/mock-ecotrack";
import { useI18n, type TranslationKey } from "@/i18n";

const RULES: { status: WaterStatus; ruleKey: TranslationKey }[] = [
  { status: "good", ruleKey: "methods.ruleGood" },
  { status: "warning", ruleKey: "methods.ruleWarning" },
  { status: "critical", ruleKey: "methods.ruleCritical" },
  { status: "nodata", ruleKey: "methods.ruleNodata" },
  { status: "offline", ruleKey: "methods.ruleOffline" },
];

export default function MethodsPage() {
  const { t } = useI18n();

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            {t("methods.title")}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {t("methods.subtitle")}
          </p>
        </div>

        <div className="divide-y divide-border-default rounded-lg border border-border-default bg-bg-surface">
          {RULES.map((item) => (
            <div
              key={item.status}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:gap-6"
            >
              <div className="w-44 shrink-0">
                <StatusBadge status={item.status} />
              </div>
              <p className="text-sm text-text-secondary">{t(item.ruleKey)}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

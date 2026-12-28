"use client";

import * as React from "react";
import type { ComplianceCheck } from "@/frontend/data/mock-ecotrack";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";
import { useI18n } from "@/i18n";

export function StandardsComplianceCard({
  checks,
  title,
}: {
  checks: ComplianceCheck[];
  title?: string;
}) {
  const { t, tEnum } = useI18n();
  return (
    <section className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
      <h3 className="font-display text-base font-medium text-text-primary">
        {title ?? t("cards.complianceTitle")}
      </h3>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-default bg-bg-subtle text-xs font-medium uppercase tracking-[0.5px] text-text-secondary">
              <th scope="col" className="px-3 py-2">
                {t("cards.colParameter")}
              </th>
              <th scope="col" className="px-3 py-2">
                {t("cards.colMeasured")}
              </th>
              <th scope="col" className="px-3 py-2">
                {t("cards.colLimit")}
              </th>
              <th scope="col" className="px-3 py-2">
                {t("cards.colStatus")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-default">
            {checks.map((row) => (
              <tr key={row.parameter}>
                <td className="px-3 py-2.5 font-medium text-text-primary">
                  {tEnum("parameter", row.parameter)}
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-text-primary">
                  {row.measured}
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-text-secondary">
                  {row.standard}: {row.limit}
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge
                    status={row.status === "Breached" ? "critical" : "good"}
                    label={tEnum("compliance", row.status)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

import * as React from "react";
import type { ComplianceCheck } from "@/frontend/data/mock-ecotrack";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";

export function StandardsComplianceCard({
  checks,
  title = "Standards Compliance (CPCB / WHO)",
}: {
  checks: ComplianceCheck[];
  title?: string;
}) {
  return (
    <section className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
      <h3 className="font-display text-base font-medium text-text-primary">
        {title}
      </h3>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-default bg-bg-subtle text-xs font-medium uppercase tracking-[0.5px] text-text-secondary">
              <th scope="col" className="px-3 py-2">
                Parameter
              </th>
              <th scope="col" className="px-3 py-2">
                Measured
              </th>
              <th scope="col" className="px-3 py-2">
                CPCB / WHO Limit
              </th>
              <th scope="col" className="px-3 py-2">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-default">
            {checks.map((row) => (
              <tr key={row.parameter}>
                <td className="px-3 py-2.5 font-medium text-text-primary">
                  {row.parameter}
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
                    label={row.status}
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

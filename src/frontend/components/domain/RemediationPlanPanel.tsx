"use client";

import * as React from "react";
import type { RemediationStep } from "@/frontend/data/mock-ecotrack";
import { Button } from "@/frontend/components/ui/Button";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";

export function RemediationPlanPanel({
  steps,
  showAdminActions = false,
}: {
  steps: RemediationStep[];
  showAdminActions?: boolean;
}) {
  const [actionStatus, setActionStatus] = React.useState<string | null>(null);

  return (
    <section className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
      <div className="space-y-1">
        <div className="text-[11px] font-medium uppercase tracking-[0.5px] text-text-link">
          Tier-2 AI · CPCB / WHO Mapped
        </div>
        <h3 className="font-display text-lg font-semibold text-text-primary">
          Automated Remediation Action Plan
        </h3>
      </div>

      <ol className="space-y-3">
        {steps.map((item) => {
          const priorityStatus =
            item.priority === "Immediate"
              ? "critical"
              : item.priority === "24h"
                ? "warning"
                : "info";

          return (
            <li
              key={item.step}
              className="rounded-lg border border-border-default bg-bg-page p-3.5 space-y-2"
            >
              <div className="text-sm font-medium text-text-primary">
                {item.step}. {item.action}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={priorityStatus} label={item.priority} />
                <span className="rounded bg-bg-subtle px-2 py-0.5 text-xs font-medium text-text-secondary">
                  {item.assignee}
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      {showAdminActions && (
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => setActionStatus("Remediation plan approved.")}
            >
              Approve Plan
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setActionStatus("Assigned to Field Tech (esp32-powai-n02).")
              }
            >
              Assign to Technician
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActionStatus("Exported remediation PDF.")}
            >
              Export PDF
            </Button>
          </div>
          {actionStatus && (
            <p role="status" className="text-xs font-medium text-text-link">
              {actionStatus}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

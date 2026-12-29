"use client";

import * as React from "react";
import type { RemediationStep } from "@/frontend/data/mock-ecotrack";
import { Button } from "@/frontend/components/ui/Button";
import { StatusBadge } from "@/frontend/components/ui/StatusBadge";
import { useI18n } from "@/i18n";

export function RemediationPlanPanel({
  steps,
  showAdminActions = false,
  planId,
  initialStatus,
  generatedBy = "Tier-2 AI · CPCB / WHO Mapped",
}: {
  steps: RemediationStep[];
  showAdminActions?: boolean;
  planId?: string | null;
  initialStatus?: string;
  generatedBy?: string;
}) {
  const { t, tEnum } = useI18n();
  const propKey = `${planId ?? ""}|${initialStatus ?? ""}`;
  const [statusOverride, setStatusOverride] = React.useState<{
    key: string;
    message: string;
  } | null>(null);
  const [busy, setBusy] = React.useState(false);

  const actionStatus =
    statusOverride?.key === propKey
      ? statusOverride.message
      : initialStatus && initialStatus !== "draft"
        ? t("cards.planStatus", { status: initialStatus })
        : null;

  const setActionStatus = (message: string | null) => {
    setStatusOverride(message === null ? null : { key: propKey, message });
  };

  const runAction = async (action: "approve" | "assign") => {
    if (!planId) {
      setActionStatus(
        action === "approve"
          ? t("cards.planApproved")
          : t("cards.planAssigned")
      );
      return;
    }
    setBusy(true);
    setActionStatus(null);
    try {
      const res = await fetch(
        `/api/admin/remediation/${encodeURIComponent(planId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      const data = (await res.json()) as {
        error?: string;
        notifiedCount?: number;
        emailsSent?: number;
      };
      if (!res.ok) {
        setActionStatus(data.error ?? t("cards.actionFailed"));
        return;
      }
      if (action === "approve") {
        if (typeof data.notifiedCount === "number" && data.notifiedCount > 0) {
          setActionStatus(
            t("cards.planApprovedNotified", {
              count: data.notifiedCount,
              emails: data.emailsSent ?? 0,
            })
          );
        } else {
          setActionStatus(t("cards.planApprovedLogged"));
        }
      } else {
        setActionStatus(t("cards.planAssignedLogged"));
      }
    } catch {
      setActionStatus(t("cards.networkErrorPlan"));
    } finally {
      setBusy(false);
    }
  };

  const handleExportPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 28, "F");
    doc.setFillColor(13, 148, 136);
    doc.rect(0, 28, 210, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text("EcoTrack - Remediation Action Plan", 14, 15);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225);
    doc.text(
      `${planId ? `Plan ID: ${planId}  |  ` : ""}${generatedBy}  |  ${new Date().toLocaleString("en-IN")}`,
      14,
      22
    );

    autoTable(doc, {
      startY: 38,
      margin: { left: 14, right: 14 },
      head: [["#", "Priority", "Assignee", "Recommended Action"]],
      body: steps.map((s) => [String(s.step), s.priority, s.assignee, s.action]),
      styles: { fontSize: 9, cellPadding: 3, textColor: [30, 41, 59] },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
      columnStyles: {
        0: { cellWidth: 10 },
        1: { cellWidth: 32 },
        2: { cellWidth: 26 },
      },
    });

    doc.save(`ecotrack-remediation-${planId ?? "plan"}.pdf`);
  };

  return (
    <section className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4 print:border-0 print:p-0">
      <div className="space-y-1">
        <div className="text-[11px] font-medium uppercase tracking-[0.5px] text-text-link">
          {generatedBy}
        </div>
        <h3 className="font-display text-lg font-semibold text-text-primary">
          {t("cards.remediationTitle")}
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
                <StatusBadge status={priorityStatus} label={tEnum("priority", item.priority)} />
                <span className="rounded bg-bg-subtle px-2 py-0.5 text-xs font-medium text-text-secondary">
                  {tEnum("assignee", item.assignee)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      {showAdminActions && (
        <div className="space-y-2 pt-1 print:hidden">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              loading={busy}
              onClick={() => void runAction("approve")}
            >
              {t("cards.approvePlan")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => void runAction("assign")}
            >
              {t("cards.assignTech")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleExportPdf()}
            >
              {t("cards.exportPdf")}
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

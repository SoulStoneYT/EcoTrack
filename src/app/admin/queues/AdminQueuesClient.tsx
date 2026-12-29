"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import {
  AppShell,
  Button,
  Checkbox,
  DataTable,
  DataTableSkeleton,
  FilterChip,
  ImageLightbox,
  InspectorDrawerSkeleton,
  RemediationPlanPanel,
  StandardsComplianceCard,
  StatusBadge,
  WQIBadge,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import type {
  RemediationPlanSummary,
  UnifiedQueueItem,
} from "@/app/api/admin/queues/route";
import type {
  ComplianceCheck,
  RemediationStep,
} from "@/frontend/data/mock-ecotrack";

type QueueTab = "All" | "Alerts" | "Devices" | "Reports" | "Community";

export default function AdminQueuesPage() {
  const [items, setItems] = React.useState<UnifiedQueueItem[]>([]);
  const [fallbackChecks, setFallbackChecks] = React.useState<ComplianceCheck[]>([]);
  const [checksByAlertId, setChecksByAlertId] = React.useState<
    Record<string, ComplianceCheck[]>
  >({});
  const [fallbackSteps, setFallbackSteps] = React.useState<RemediationStep[]>([]);
  const [fallbackPlanId, setFallbackPlanId] = React.useState<string | null>(null);
  const [fallbackPlanStatus, setFallbackPlanStatus] = React.useState<string>("draft");
  const [fallbackGeneratedBy, setFallbackGeneratedBy] = React.useState<string>(
    "Tier-2 AI · CPCB / WHO Mapped"
  );
  const [plansByAlertId, setPlansByAlertId] = React.useState<
    Record<string, RemediationPlanSummary>
  >({});
  const [loading, setLoading] = React.useState(true);

  const [filter, setFilter] = React.useState<QueueTab>("All");
  const [selectedId, setSelectedId] = React.useState<string>("");
  const [decision, setDecision] = React.useState<string | null>(null);
  const [postToTelegram, setPostToTelegram] = React.useState(false);
  const [draftStatus, setDraftStatus] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);

  const applyQueueData = React.useCallback((data: Record<string, unknown>) => {
    const rows = (data.items ?? []) as UnifiedQueueItem[];
    setItems(rows);
    setFallbackChecks((data.complianceChecks ?? []) as ComplianceCheck[]);
    setChecksByAlertId(
      (data.checksByAlertId ?? {}) as Record<string, ComplianceCheck[]>
    );
    setFallbackSteps((data.remediationSteps ?? []) as RemediationStep[]);
    setFallbackPlanId((data.remediationPlanId as string | null) ?? null);
    setFallbackPlanStatus((data.remediationPlanStatus as string) ?? "draft");
    setFallbackGeneratedBy(
      (data.remediationGeneratedBy as string) ?? "Tier-2 AI · CPCB / WHO Mapped"
    );
    setPlansByAlertId(
      (data.plansByAlertId ?? {}) as Record<string, RemediationPlanSummary>
    );
    if (rows[0]) {
      setSelectedId((prev) => prev || rows[0].id);
    }
  }, []);

  const loadQueue = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/queues");
      if (!res.ok) return;
      const data = (await res.json()) as Record<string, unknown>;
      applyQueueData(data);
    } finally {
      setLoading(false);
    }
  }, [applyQueueData]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/queues")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Record<string, unknown> | null) => {
        if (active && data) applyQueueData(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyQueueData]);

  const filtered = items.filter(
    (item) => filter === "All" || item.category === filter
  );
  const selected =
    items.find((item) => item.id === selectedId) ?? filtered[0] ?? items[0];

  const activeChecks =
    selected?.sourceType === "alert" &&
    checksByAlertId[selected.sourceId]?.length
      ? checksByAlertId[selected.sourceId]
      : fallbackChecks;

  const matchedPlan =
    selected?.sourceType === "alert"
      ? plansByAlertId[selected.sourceId]
      : undefined;

  const activePlanSteps = matchedPlan?.steps.length
    ? matchedPlan.steps
    : fallbackSteps;
  const activePlanId = matchedPlan?.id ?? fallbackPlanId;
  const activePlanStatus = matchedPlan?.status ?? fallbackPlanStatus;
  const activeGeneratedBy = matchedPlan?.generatedBy ?? fallbackGeneratedBy;

  const submitDecision = async (action: "approved" | "flagged" | "dismissed") => {
    if (!selected || selected.sourceType === "device") {
      setDecision("Device offline alerts resolve automatically on node reconnect.");
      return;
    }
    setBusy(true);
    setDecision(null);
    try {
      const res = await fetch("/api/admin/queues/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: selected.sourceType,
          sourceId: selected.sourceId,
          decision: action,
          label: selected.item,
          postToTelegram: action === "approved" && postToTelegram,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        telegramSent?: boolean;
        telegramError?: string;
      };
      if (!res.ok) {
        setDecision(data.error ?? "Decision failed.");
        return;
      }
      const tgNote = data.telegramSent
        ? " & posted to Telegram"
        : data.telegramError
          ? ` (Telegram failed: ${data.telegramError})`
          : "";
      setDecision(
        `Marked "${selected.item}" as ${action}${tgNote} & logged to audit trail.`
      );
      setPostToTelegram(false);
      await loadQueue();
    } finally {
      setBusy(false);
    }
  };

  const generateDrafts = async () => {
    setGenerating(true);
    setDraftStatus(null);
    try {
      const res = await fetch("/api/cron/monthly-reports", {
        method: "POST",
      });
      const data = (await res.json()) as {
        error?: string;
        created?: string[];
        skipped?: string[];
        provider?: string;
      };
      if (!res.ok) {
        setDraftStatus(data.error ?? "Could not generate monthly report drafts.");
        return;
      }
      const createdCount = data.created?.length ?? 0;
      const skippedCount = data.skipped?.length ?? 0;
      setDraftStatus(
        createdCount > 0
          ? `Created ${createdCount} AI draft(s) via ${data.provider ?? "fallback"} (${skippedCount} already existed).`
          : `All ${skippedCount} water body draft(s) for this month already exist.`
      );
      await loadQueue();
    } catch {
      setDraftStatus("Network error while generating monthly drafts.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-3xl font-bold text-text-primary">
                Admin Review Queue
              </h1>
              <Button
                variant="secondary"
                size="sm"
                loading={generating}
                onClick={() => void generateDrafts()}
              >
                {!generating && <Sparkles className="h-4 w-4" aria-hidden />}
                <span>{generating ? "Generating..." : "Generate AI Drafts"}</span>
              </Button>
            </div>

            {draftStatus && (
              <p
                role="status"
                className="rounded-lg border border-border-default bg-bg-surface px-4 py-2.5 text-xs font-medium text-text-link"
              >
                {draftStatus}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {(["All", "Alerts", "Devices", "Reports", "Community"] as QueueTab[]).map(
                (tab) => (
                  <FilterChip
                    key={tab}
                    active={filter === tab}
                    onClick={() => setFilter(tab)}
                  >
                    {tab}
                  </FilterChip>
                )
              )}
            </div>

            {loading && items.length === 0 ? (
              <DataTableSkeleton
                columns={4}
                rows={6}
                label="Loading review queue"
              />
            ) : (
              <DataTable<UnifiedQueueItem>
                caption="Admin review queue"
                rows={filtered}
                rowKey={(r) => r.id}
                onRowClick={(r) => {
                  setSelectedId(r.id);
                  setDecision(null);
                  setPostToTelegram(false);
                }}
                columns={[
                  { key: "item", header: "Item", render: (r) => r.item },
                  {
                    key: "waterBody",
                    header: "Water Body",
                    render: (r) => r.waterBody,
                  },
                  {
                    key: "status",
                    header: "Status",
                    render: (r) => (
                      <StatusBadge status={r.status} label={r.reviewStatus} />
                    ),
                  },
                  {
                    key: "time",
                    header: "Time",
                    render: (r) => (
                      <span className="text-xs text-text-secondary">
                        {r.time}
                      </span>
                    ),
                  },
                ]}
              />
            )}
          </div>

          {loading && !selected ? (
            <InspectorDrawerSkeleton showMedia actions={3} />
          ) : selected && (
            <aside className="min-w-0 h-fit rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selected.status} label={selected.reviewStatus} />
                <WQIBadge score={selected.wqi} showLabel />
              </div>
              {selected.anomalyScore && (
                <p className="font-mono text-xs font-medium text-status-critical-fg">
                  {selected.anomalyScore}
                </p>
              )}
              <h2 className="font-display text-xl font-semibold text-text-primary">
                {selected.item}
              </h2>
              <p className="text-sm text-text-secondary">
                {selected.waterBody} · {selected.time}
              </p>
              <p className="text-sm text-text-primary leading-relaxed">
                {selected.notes}
              </p>

              {selected.photoUrl && (
                <div className="overflow-hidden rounded-lg border border-border-default">
                  <ImageLightbox
                    src={selected.photoUrl}
                    alt={`Community observation for ${selected.waterBody}`}
                    title={selected.item}
                    caption={`${selected.waterBody} · ${selected.time}`}
                    imgClassName="max-h-52 w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    triggerClassName="rounded-none"
                  />
                </div>
              )}

              {selected.sourceType !== "device" && (
                <div className="pt-1">
                  <Checkbox
                    label="Also post to Telegram on Approve"
                    checked={postToTelegram}
                    onCheckedChange={(checked) => setPostToTelegram(Boolean(checked))}
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void submitDecision("approved")}
                >
                  Approve
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void submitDecision("flagged")}
                >
                  Flag
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={busy}
                  onClick={() => void submitDecision("dismissed")}
                >
                  Dismiss
                </Button>
              </div>

              {decision && (
                <p role="status" className="text-xs font-medium text-text-link">
                  {decision}
                </p>
              )}

              {selected.category === "Alerts" && (
                <div className="space-y-4 pt-2 border-t border-border-default">
                  {activeChecks.length > 0 && (
                    <StandardsComplianceCard checks={activeChecks} />
                  )}
                  {activePlanSteps.length > 0 && (
                    <RemediationPlanPanel
                      steps={activePlanSteps}
                      showAdminActions
                      planId={activePlanId}
                      initialStatus={activePlanStatus}
                      generatedBy={activeGeneratedBy}
                    />
                  )}
                </div>
              )}
            </aside>
          )}
        </div>
      </div>
    </AppShell>
  );
}

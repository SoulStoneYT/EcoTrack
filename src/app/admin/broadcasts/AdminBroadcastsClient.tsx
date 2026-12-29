"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Info,
  Send,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  Button,
  DataTable,
  DataTableSkeleton,
  StatusBadge,
  Toggle,
} from "@/frontend/components";
import { getTelegramChannelUrl } from "@/frontend/components/ui/TelegramJoinButton";
import type { BroadcastHistoryItem } from "@/app/api/admin/integrations/telegram/broadcast/route";

type BroadcastCategory =
  | "update"
  | "advisory"
  | "urgent"
  | "recovery"
  | "maintenance";

type BroadcastTarget = "public" | "ops";

export interface BroadcastWaterBodyOption {
  id: string;
  name: string;
  slug: string;
  location: string;
}

const CATEGORY_OPTIONS: Array<{
  value: BroadcastCategory;
  label: string;
  badge: string;
  Icon: typeof Info;
}> = [
  { value: "update", label: "Update", badge: "UPDATE", Icon: Info },
  { value: "advisory", label: "Advisory", badge: "ADVISORY", Icon: AlertTriangle },
  {
    value: "urgent",
    label: "Urgent",
    badge: "URGENT ADVISORY",
    Icon: AlertOctagon,
  },
  { value: "recovery", label: "All Clear", badge: "ALL CLEAR", Icon: CheckCircle2 },
  { value: "maintenance", label: "Maintenance", badge: "MAINTENANCE", Icon: Wrench },
];

const TEMPLATES: Array<{
  label: string;
  category: BroadcastCategory;
  preferredTarget: BroadcastTarget;
  silent: boolean;
  title: string;
  body: string;
}> = [
  {
    label: "Water Quality Advisory",
    category: "advisory",
    preferredTarget: "public",
    silent: false,
    title: "Temporary water-quality advisory",
    body: "Elevated readings were observed at this monitoring site. Our field team is verifying the sample on-site. Please avoid direct contact or recreational use until the next update.",
  },
  {
    label: "Scheduled Maintenance",
    category: "maintenance",
    preferredTarget: "ops",
    silent: true,
    title: "Scheduled sensor calibration window",
    body: "ESP32 probes will undergo routine calibration and cleaning over the next 2 hours. Temporary gaps or brief spikes may appear in live readings during this window.",
  },
  {
    label: "Field Sampling Notice",
    category: "update",
    preferredTarget: "public",
    silent: false,
    title: "Field sampling & verification scheduled",
    body: "EcoTrack technicians are collecting reference water samples today to cross-check live IoT sensors and Sentinel-2 satellite observations.",
  },
  {
    label: "All-Clear / Recovery",
    category: "recovery",
    preferredTarget: "public",
    silent: true,
    title: "Water quality back within normal limits",
    body: "Follow-up readings confirm parameters have returned within CPCB Class C and WHO baseline thresholds. Live monitoring continues normally.",
  },
];

const FIELD_BASE =
  "w-full rounded-lg border border-border-default bg-bg-surface text-sm text-text-primary placeholder:text-text-secondary transition-shadow hover:border-text-primary focus:border-2 focus:border-text-primary focus:shadow-[0_0_0_3px_var(--focus-ring)] focus:outline-none";

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AdminBroadcastsClient({
  waterBodies,
}: {
  waterBodies: BroadcastWaterBodyOption[];
}) {
  const [publicConfigured, setPublicConfigured] = React.useState<boolean | null>(
    null
  );
  const [opsConfigured, setOpsConfigured] = React.useState<boolean>(false);
  const [publicChannelLabel, setPublicChannelLabel] = React.useState<string | null>(
    null
  );
  const [history, setHistory] = React.useState<BroadcastHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [target, setTarget] = React.useState<BroadcastTarget>("public");
  const [category, setCategory] = React.useState<BroadcastCategory>("update");
  const [waterBodyId, setWaterBodyId] = React.useState<string>("");
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [customUrl, setCustomUrl] = React.useState("");
  const [silent, setSilent] = React.useState(false);

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<BroadcastHistoryItem | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const [testingTarget, setTestingTarget] = React.useState<BroadcastTarget | null>(
    null
  );
  const [deletingId, setDeletingId] = React.useState<number | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

  const loadState = React.useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoadingHistory(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/admin/integrations/telegram/broadcast");
      if (!res.ok) {
        setLoadError(
          res.status === 401 || res.status === 403
            ? "You do not have permission to view broadcast settings."
            : "Could not load Telegram broadcast status and history."
        );
        return;
      }
      const data = (await res.json()) as {
        publicConfigured?: boolean;
        opsConfigured?: boolean;
        publicChannelLabel?: string | null;
        items?: BroadcastHistoryItem[];
      };
      setPublicConfigured(Boolean(data.publicConfigured));
      setOpsConfigured(Boolean(data.opsConfigured));
      setPublicChannelLabel(data.publicChannelLabel ?? null);
      setHistory(data.items ?? []);
    } catch {
      setLoadError("Network error while loading Telegram broadcast status.");
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/integrations/telegram/broadcast")
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setLoadError(
            res.status === 401 || res.status === 403
              ? "You do not have permission to view broadcast settings."
              : "Could not load Telegram broadcast status and history."
          );
          return;
        }
        const data = (await res.json()) as {
          publicConfigured?: boolean;
          opsConfigured?: boolean;
          publicChannelLabel?: string | null;
          items?: BroadcastHistoryItem[];
        };
        if (!active) return;
        setLoadError(null);
        setPublicConfigured(Boolean(data.publicConfigured));
        setOpsConfigured(Boolean(data.opsConfigured));
        setPublicChannelLabel(data.publicChannelLabel ?? null);
        setHistory(data.items ?? []);
      })
      .catch(() => {
        if (active) {
          setLoadError("Network error while loading Telegram broadcast status.");
        }
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedMeta =
    CATEGORY_OPTIONS.find((c) => c.value === category) ?? CATEGORY_OPTIONS[0];
  const SelectedIcon = selectedMeta.Icon;
  const selectedWb = waterBodies.find((w) => w.id === waterBodyId) ?? null;
  const channelUrl = getTelegramChannelUrl();

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    setCategory(tpl.category);
    setTarget(
      tpl.preferredTarget === "ops" && opsConfigured ? "ops" : "public"
    );
    setSilent(tpl.silent);
    setTitle(tpl.title);
    setBody(tpl.body);
    setFeedback(null);
    setModalError(null);
  };

  const handleTest = async (testTarget: BroadcastTarget) => {
    setTestingTarget(testTarget);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/integrations/telegram/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: testTarget }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        messageId?: number | null;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setFeedback({
          tone: "error",
          text: data.error ?? "Telegram test failed.",
        });
        return;
      }
      setFeedback({
        tone: "ok",
        text: `Test message sent to ${testTarget === "ops" ? "Ops" : publicChannelLabel ?? "public"} channel (message #${data.messageId ?? "?"}).`,
      });
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while sending Telegram test.",
      });
    } finally {
      setTestingTarget(null);
    }
  };

  const executeSend = async () => {
    setSending(true);
    setFeedback(null);
    setModalError(null);
    try {
      const res = await fetch("/api/admin/integrations/telegram/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target,
          category,
          title: title.trim(),
          body: body.trim(),
          waterBodyId: waterBodyId || null,
          customUrl: customUrl.trim() || null,
          disableNotification: silent,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        messageId?: number | null;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        const msg = data.error ?? "Broadcast failed.";
        if (confirmOpen) setModalError(msg);
        else setFeedback({ tone: "error", text: msg });
        return;
      }
      setConfirmOpen(false);
      setModalError(null);
      setTitle("");
      setBody("");
      setCustomUrl("");
      setFeedback({
        tone: "ok",
        text: `Broadcast published to ${target === "ops" ? "Ops channel" : publicChannelLabel ?? "public channel"}${data.messageId ? ` (message #${data.messageId})` : ""}.`,
      });
      await loadState();
    } catch {
      const msg = "Network error while sending broadcast.";
      if (confirmOpen) setModalError(msg);
      else setFeedback({ tone: "error", text: msg });
    } finally {
      setSending(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget?.messageId) return;
    setDeletingId(deleteTarget.messageId);
    setFeedback(null);
    setDeleteError(null);
    try {
      const res = await fetch("/api/admin/integrations/telegram/broadcast", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: deleteTarget.target,
          messageId: deleteTarget.messageId,
          title: deleteTarget.title,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setDeleteError(
          data.error ?? "Could not delete message from Telegram."
        );
        return;
      }
      const removedId = deleteTarget.messageId;
      setDeleteTarget(null);
      setFeedback({
        tone: "ok",
        text: `Removed message #${removedId} from Telegram.`,
      });
      await loadState();
    } catch {
      setDeleteError("Network error while deleting Telegram message.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setModalError(null);
    if (!title.trim() || !body.trim()) {
      setFeedback({
        tone: "error",
        text: "Please enter both a title and message body.",
      });
      return;
    }
    if (target === "public") {
      setConfirmOpen(true);
    } else {
      void executeSend();
    }
  };

  const targetReady = target === "ops" ? opsConfigured : Boolean(publicConfigured);

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Telegram Broadcasts
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Push manual advisories, maintenance updates, and announcements directly
            to your Telegram channel.
          </p>
        </div>
        {channelUrl && (
          <a
            href={channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] w-fit items-center gap-1.5 rounded-lg border border-border-default bg-bg-surface px-4 text-sm font-medium text-text-primary transition-colors hover:bg-bg-subtle md:min-h-[38px]"
          >
            <span>Open channel</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
      </div>

      {/* Status strip */}
      <div className="flex flex-col gap-3 rounded-lg border border-border-default bg-bg-surface px-4 py-3 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              status={publicConfigured ? "good" : "warning"}
              label={
                publicConfigured === null
                  ? "Checking"
                  : publicConfigured
                    ? "Connected"
                    : "Not configured"
              }
            />
            <span className="text-text-secondary">
              Public:{" "}
              <strong className="text-xs font-medium text-text-primary">
                {publicChannelLabel ?? "Channel not connected"}
              </strong>
            </span>
          </div>
          <span className="hidden h-4 w-px bg-border-default sm:inline-block" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              status={opsConfigured ? "good" : "info"}
              label={opsConfigured ? "Connected" : "Optional"}
            />
            <span className="text-text-secondary">
              Ops:{" "}
              <strong className="text-xs font-medium text-text-primary">
                {opsConfigured ? "Configured" : "Not configured"}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={testingTarget === "public"}
            disabled={!publicConfigured}
            onClick={() => void handleTest("public")}
            className="min-h-[44px] md:min-h-[32px]"
          >
            Test public
          </Button>
          {opsConfigured && (
            <Button
              variant="secondary"
              size="sm"
              loading={testingTarget === "ops"}
              onClick={() => void handleTest("ops")}
              className="min-h-[44px] md:min-h-[32px]"
            >
              Test ops
            </Button>
          )}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-status-critical-fg/30 bg-status-critical-bg px-4 py-3 text-sm font-medium text-status-critical-fg"
        >
          <span>{loadError}</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadState(true)}
            className="min-h-[44px] md:min-h-[32px]"
          >
            Retry
          </Button>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          className={[
            "rounded-lg border px-4 py-3 text-sm font-medium",
            feedback.tone === "error"
              ? "border-status-critical-fg/30 bg-status-critical-bg text-status-critical-fg"
              : "border-border-default bg-bg-surface text-text-link",
          ].join(" ")}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-lg border border-border-default bg-bg-surface p-6"
        >
          <div className="space-y-2">
            <span className="text-xs font-medium uppercase tracking-[0.5px] text-text-secondary">
              Quick templates
            </span>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-border-default bg-bg-page px-3 text-xs font-medium text-text-primary transition-colors hover:bg-bg-subtle cursor-pointer md:min-h-[34px]"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-text-primary">
                Target channel
              </span>
              <div className="relative">
                <select
                  value={target}
                  onChange={(e) =>
                    setTarget(e.target.value === "ops" ? "ops" : "public")
                  }
                  className={`${FIELD_BASE} h-[42px] appearance-none pl-3.5 pr-9`}
                >
                  <option value="public">
                    Public ({publicChannelLabel ?? "default channel"})
                  </option>
                  <option value="ops" disabled={!opsConfigured}>
                    Ops channel {opsConfigured ? "" : "(not configured)"}
                  </option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-text-primary">
                Message type
              </span>
              <div className="relative">
                <select
                  value={category}
                  onChange={(e) => {
                    const next = e.target.value as BroadcastCategory;
                    setCategory(next);
                    if (next === "recovery") setSilent(true);
                  }}
                  className={`${FIELD_BASE} h-[42px] appearance-none pl-3.5 pr-9`}
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
                  aria-hidden
                />
              </div>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-text-primary">
              Water body (optional)
            </span>
            <div className="relative">
              <select
                value={waterBodyId}
                onChange={(e) => setWaterBodyId(e.target.value)}
                className={`${FIELD_BASE} h-[42px] appearance-none pl-3.5 pr-9`}
              >
                <option value="">General announcement (all water bodies)</option>
                {waterBodies.map((wb) => (
                  <option key={wb.id} value={wb.id}>
                    {wb.name} ({wb.location})
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary"
                aria-hidden
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-primary">Title</span>
              <span className="font-mono text-xs text-text-secondary">
                {title.length}/120
              </span>
            </div>
            <input
              type="text"
              maxLength={120}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Field sampling at Powai Lake today"
              className={`${FIELD_BASE} h-[42px] px-3.5`}
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-primary">
                Message
              </span>
              <span className="font-mono text-xs text-text-secondary">
                {body.length}/2000
              </span>
            </div>
            <textarea
              rows={5}
              maxLength={2000}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a clear, plain-language update for subscribers..."
              className={`${FIELD_BASE} px-3.5 py-2.5`}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-text-primary">
              Custom link URL (optional)
            </span>
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://... (defaults to water body or alerts page)"
              className={`${FIELD_BASE} h-[42px] px-3.5`}
            />
          </label>

          <div className="pt-1">
            <Toggle
              label="Send silently (no push notification sound)"
              checked={silent}
              onCheckedChange={setSilent}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-default pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px] md:min-h-[34px]"
              onClick={() => {
                setTitle("");
                setBody("");
                setCustomUrl("");
                setWaterBodyId("");
                setFeedback(null);
                setModalError(null);
              }}
            >
              Clear
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={sending}
              disabled={!targetReady || !title.trim() || !body.trim()}
            >
              {!sending && <Send className="h-4 w-4" aria-hidden />}
              <span>
                {target === "ops" ? "Send to Ops channel" : "Publish to Telegram"}
              </span>
            </Button>
          </div>
        </form>

        {/* Live preview */}
        <aside className="h-fit space-y-3 rounded-lg border border-border-default bg-bg-surface p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              Live Telegram preview
            </h2>
            <span className="font-mono text-xs text-text-secondary">
              {silent ? "Silent" : "With chime"}
            </span>
          </div>

          <div className="space-y-2 rounded-xl border border-border-default bg-bg-page p-4 text-sm leading-relaxed text-text-primary">
            <p className="text-xs font-semibold text-text-link">
              {target === "ops" ? "EcoTrack Ops" : "EcoTrack"}{" "}
              {target === "public" && publicChannelLabel
                ? `(${publicChannelLabel})`
                : ""}
            </p>
            <p className="flex items-center gap-1.5">
              <SelectedIcon className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden />
              <strong>{selectedMeta.badge}</strong>
              {selectedWb ? <span>— {selectedWb.name}</span> : null}
            </p>
            <p className="font-semibold">
              {title.trim() || "Your broadcast title appears here"}
            </p>
            <p className="whitespace-pre-wrap text-text-secondary">
              {body.trim() ||
                "Compose your update on the left to preview how it will appear in Telegram."}
            </p>
            <p className="pt-1 text-xs font-medium text-text-link underline">
              {customUrl.trim()
                ? "Read more on EcoTrack"
                : selectedWb
                  ? "View live readings on EcoTrack"
                  : "Open EcoTrack Alerts"}
            </p>
          </div>

          <p className="text-xs text-text-secondary">
            HTML is escaped automatically server-side. Posts sent to{" "}
            <strong className="text-text-primary">
              {publicChannelLabel ?? "the public channel"}
            </strong>{" "}
            can be retracted below within 48 hours.
          </p>
        </aside>
      </div>

      {/* History */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-text-primary">
          Recent broadcasts
        </h2>
        {loadingHistory && history.length === 0 ? (
          <DataTableSkeleton
            columns={5}
            rows={4}
            label="Loading Telegram broadcast history"
          />
        ) : (
          <DataTable<BroadcastHistoryItem>
            caption="Recent Telegram broadcasts"
            rows={history}
            rowKey={(item) => item.id}
            emptyMessage="No manual Telegram broadcasts sent yet."
            columns={[
              {
                key: "title",
                header: "Message",
                render: (item) => (
                  <div className="space-y-0.5">
                    <div
                      className={
                        item.deleted
                          ? "line-through text-text-secondary"
                          : "font-medium text-text-primary"
                      }
                    >
                      {item.title}
                    </div>
                    <div className="font-mono text-[11px] uppercase text-text-secondary">
                      {item.category}
                      {item.messageId ? ` · #${item.messageId}` : ""}
                    </div>
                  </div>
                ),
              },
              {
                key: "target",
                header: "Channel",
                render: (item) => (
                  <span className="font-mono text-xs uppercase text-text-secondary">
                    {item.target}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (item) => (
                  <StatusBadge
                    status={item.deleted ? "offline" : item.severity}
                    label={item.deleted ? "Deleted" : "Sent"}
                  />
                ),
              },
              {
                key: "actor",
                header: "Sent by",
                render: (item) => (
                  <span className="text-xs text-text-secondary">
                    {item.actor} · {formatShortTime(item.createdAt)}
                  </span>
                ),
              },
              {
                key: "actions",
                header: "Actions",
                className: "text-right",
                render: (item) =>
                  item.canDelete && item.messageId ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete broadcast ${item.title}`}
                      loading={deletingId === item.messageId}
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(item);
                      }}
                      className="min-h-[44px] text-status-critical-fg md:min-h-[32px]"
                    >
                      {deletingId !== item.messageId && (
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      )}
                      <span>Delete</span>
                    </Button>
                  ) : null,
              },
            ]}
          />
        )}
      </section>

      {/* Public broadcast confirmation modal */}
      <Dialog.Root
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) setModalError(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-scrim)] backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[460px] -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-xl border border-border-default bg-bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <Dialog.Title className="font-display text-xl font-semibold text-text-primary">
                Publish to {publicChannelLabel ?? "public channel"}?
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close confirmation dialog"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="text-sm text-text-secondary">
              This will immediately send{" "}
              <strong className="text-text-primary">&ldquo;{title.trim()}&rdquo;</strong>{" "}
              as a <strong className="text-text-primary">{selectedMeta.label}</strong>{" "}
              {silent ? "(silently) " : ""}to all subscribers on Telegram.
            </Dialog.Description>
            {modalError && (
              <p
                role="alert"
                className="rounded-lg border border-status-critical-fg/30 bg-status-critical-bg px-3 py-2 text-xs font-medium text-status-critical-fg"
              >
                {modalError}
              </p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close asChild>
                <Button variant="secondary" disabled={sending}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button
                variant={category === "urgent" ? "destructive" : "primary"}
                loading={sending}
                onClick={() => void executeSend()}
              >
                Confirm &amp; send
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Delete broadcast confirmation modal */}
      <Dialog.Root
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deletingId) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-scrim)] backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-xl border border-border-default bg-bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <Dialog.Title className="font-display text-xl font-semibold text-text-primary">
                Delete Telegram post?
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close delete dialog"
                  disabled={Boolean(deletingId)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="text-sm text-text-secondary">
              This will permanently remove{" "}
              <strong className="text-text-primary">
                &ldquo;{deleteTarget?.title}&rdquo;
              </strong>
              {deleteTarget?.messageId ? ` (#${deleteTarget.messageId})` : ""} from
              the Telegram {deleteTarget?.target ?? "public"} channel.
            </Dialog.Description>
            {deleteError && (
              <p
                role="alert"
                className="rounded-lg border border-status-critical-fg/30 bg-status-critical-bg px-3 py-2 text-xs font-medium text-status-critical-fg"
              >
                {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close asChild>
                <Button variant="secondary" disabled={Boolean(deletingId)}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button
                variant="destructive"
                loading={Boolean(deletingId)}
                onClick={() => void executeDelete()}
              >
                Delete post
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

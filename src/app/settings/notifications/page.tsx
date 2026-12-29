"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ExternalLink,
  RefreshCw,
  Send,
  Unlink,
  X,
} from "lucide-react";
import {
  AppShell,
  Button,
  Checkbox,
  RadioGroup,
  RadioItem,
  SkeletonBadge,
  SkeletonBlock,
  SkeletonButton,
  SkeletonRegion,
  StatusBadge,
  TelegramJoinButton,
  Toggle,
} from "@/frontend/components";
import { useUserRole } from "@/frontend/context/RoleContext";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export default function NotificationSettingsPage() {
  const { profile, loading: authLoading } = useUserRole();
  const { t } = useI18n();
  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [followedIds, setFollowedIds] = React.useState<Set<string>>(new Set());

  const [email, setEmail] = React.useState(true);
  const [inSite, setInSite] = React.useState(true);
  const [telegramEnabled, setTelegramEnabled] = React.useState(true);
  const [telegramLinked, setTelegramLinked] = React.useState(false);
  const [telegramUsername, setTelegramUsername] = React.useState<string | null>(null);
  const [botConfigured, setBotConfigured] = React.useState<boolean | null>(null);
  const [botUsername, setBotUsername] = React.useState<string | null>(null);
  const [linkDeepUrl, setLinkDeepUrl] = React.useState<string | null>(null);
  const [linkBusy, setLinkBusy] = React.useState(false);
  const [linkNotice, setLinkNotice] = React.useState<string | null>(null);
  const [unlinkOpen, setUnlinkOpen] = React.useState(false);
  const [unlinkError, setUnlinkError] = React.useState<string | null>(null);
  const [digest, setDigest] = React.useState<"instant" | "daily">("instant");
  const [saving, setSaving] = React.useState(false);
  const [wbLoading, setWbLoading] = React.useState(true);
  const [loadedPrefsForId, setLoadedPrefsForId] = React.useState<string | null>(null);
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/water-bodies")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: WaterBody[] }) => {
        if (active) setWaterBodies(data.items ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setWbLoading(false);
      });

    if (profile) {
      Promise.all([
        fetch("/api/preferences").then((res) => (res.ok ? res.json() : null)),
        fetch("/api/integrations/telegram/link").then((res) =>
          res.ok ? res.json() : null
        ),
      ])
        .then(([data, tgData]) => {
          if (!active) return;
          if (data) {
            setEmail(Boolean(data.preferences?.email_enabled));
            setInSite(Boolean(data.preferences?.in_site_enabled));
            setTelegramEnabled(data.preferences?.telegram_enabled ?? true);
            setTelegramLinked(Boolean(data.preferences?.telegram_linked));
            setTelegramUsername(data.preferences?.telegram_username ?? null);
            setDigest(
              data.preferences?.digest_frequency === "daily" ? "daily" : "instant"
            );
            const ids = new Set<string>(
              ((data.follows ?? []) as { water_body_id: string }[]).map(
                (f) => f.water_body_id
              )
            );
            setFollowedIds(ids);
          }
          if (tgData) {
            setBotConfigured(Boolean(tgData.botConfigured));
            setBotUsername(tgData.botUsername ?? null);
            if (typeof tgData.linked === "boolean") {
              setTelegramLinked(tgData.linked);
            }
            if (tgData.username !== undefined) {
              setTelegramUsername(tgData.username ?? null);
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadedPrefsForId(profile.id);
        });
    }

    return () => {
      active = false;
    };
  }, [profile]);

  const prefsLoading = Boolean(profile && loadedPrefsForId !== profile.id);

  const handleToggleLake = async (wbId: string, nextChecked: boolean) => {
    if (!profile) return;
    setError(null);
    setSavedMsg(null);
    try {
      if (nextChecked) {
        const res = await fetch("/api/follows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            waterBodyId: wbId,
            emailAlerts: email,
            inSiteAlerts: inSite,
            telegramAlerts: telegramEnabled,
            digestFrequency: digest,
          }),
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          setError(body.error ?? t("notifications.errSave"));
          return;
        }
        setFollowedIds((prev) => new Set([...prev, wbId]));
      } else {
        const res = await fetch(
          `/api/follows?waterBodyId=${encodeURIComponent(wbId)}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          setError(body.error ?? t("notifications.errSave"));
          return;
        }
        setFollowedIds((prev) => {
          const copy = new Set(prev);
          copy.delete(wbId);
          return copy;
        });
      }
    } catch {
      setError(t("notifications.errNetwork"));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailEnabled: email,
          inSiteEnabled: inSite,
          telegramEnabled,
          digestFrequency: digest,
        }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setError(body.error ?? t("notifications.errSave"));
        return;
      }
      setSavedMsg(t("notifications.savedMsg"));
    } catch {
      setError(t("notifications.errNetwork"));
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateTelegramLink = async () => {
    setLinkBusy(true);
    setLinkNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/integrations/telegram/link", {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        deepLink?: string;
        botUsername?: string;
        error?: string;
      };
      if (!res.ok || !data.deepLink) {
        setError(data.error ?? t("notifications.telegramLinkErr"));
        return;
      }
      setLinkDeepUrl(data.deepLink);
      if (data.botUsername) setBotUsername(data.botUsername);
      setLinkNotice(t("notifications.telegramLinkReady"));
    } catch {
      setError(t("notifications.errNetwork"));
    } finally {
      setLinkBusy(false);
    }
  };

  const handleRefreshTelegramStatus = async () => {
    setLinkBusy(true);
    setLinkNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/integrations/telegram/link");
      if (!res.ok) {
        setError(t("notifications.telegramLinkErr"));
        return;
      }
      const data = (await res.json()) as {
        linked?: boolean;
        username?: string | null;
        enabled?: boolean;
      };
      setTelegramLinked(Boolean(data.linked));
      setTelegramUsername(data.username ?? null);
      if (typeof data.enabled === "boolean") setTelegramEnabled(data.enabled);
      if (data.linked) {
        setLinkDeepUrl(null);
        setLinkNotice(t("notifications.telegramLinkedNotice"));
      }
    } catch {
      setError(t("notifications.errNetwork"));
    } finally {
      setLinkBusy(false);
    }
  };

  const executeUnlinkTelegram = async () => {
    setLinkBusy(true);
    setLinkNotice(null);
    setUnlinkError(null);
    try {
      const res = await fetch("/api/integrations/telegram/link", {
        method: "DELETE",
      });
      if (!res.ok) {
        setUnlinkError(t("notifications.telegramUnlinkErr"));
        return;
      }
      setTelegramLinked(false);
      setTelegramUsername(null);
      setLinkDeepUrl(null);
      setUnlinkOpen(false);
      setLinkNotice(t("notifications.telegramUnlinkedNotice"));
    } catch {
      setUnlinkError(t("notifications.errNetwork"));
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <Link
            href="/alerts"
            className="text-sm font-medium text-text-link hover:underline"
          >
            {t("notifications.backToAlerts")}
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold text-text-primary">
            {t("notifications.title")}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {t("notifications.subtitle")}
          </p>
        </div>

        {authLoading || (profile && (wbLoading || prefsLoading)) ? (
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <SkeletonRegion
              label={t("notifications.loading")}
              className="space-y-6 rounded-lg border border-border-default bg-bg-surface p-6"
            >
              <div className="space-y-3">
                <SkeletonBlock className="h-5 w-24" />
                <SkeletonBlock className="h-5 w-40" />
                <SkeletonBlock className="h-5 w-48" />
              </div>
              <div className="space-y-3 border-t border-border-default pt-5">
                <SkeletonBlock className="h-5 w-36" />
                <SkeletonBlock className="h-5 w-36" />
              </div>
              <div className="space-y-3 border-t border-border-default pt-5">
                <SkeletonBlock className="h-5 w-44" />
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-4"
                  >
                    <SkeletonBlock className="h-4 w-48" />
                    <SkeletonBadge width="w-11" height="h-6" />
                  </div>
                ))}
              </div>
              <SkeletonButton width="w-40" />
            </SkeletonRegion>
            <SkeletonRegion
              label={t("notifications.loading")}
              className="h-fit space-y-4 rounded-lg border border-border-default bg-bg-surface p-6"
            >
              <SkeletonBlock className="h-5 w-48" />
              <SkeletonBlock className="h-12 w-full" />
              <SkeletonButton width="w-48" />
            </SkeletonRegion>
          </div>
        ) : !profile ? (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between gap-5 rounded-lg border border-border-default bg-bg-surface p-6">
              <div className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-text-primary">
                  {t("notifications.telegramChannelTitle")}
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  {t("notifications.telegramChannelDesc")}
                </p>
              </div>
              <div>
                <TelegramJoinButton
                  variant="primary"
                  label={t("notifications.telegramChannelBtn")}
                />
              </div>
            </div>

            <div className="flex flex-col justify-between gap-5 rounded-lg border border-border-default bg-bg-surface p-6">
              <div className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-text-primary">
                  {t("notifications.telegramBotTitle")}
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  {t("notifications.signInPrompt")}
                </p>
              </div>
              <div>
                <Link
                  href="/account?next=/settings/notifications"
                  className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand transition-colors hover:bg-bg-brand-strong"
                >
                  {t("common.signIn")}
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
            {/* Left: Delivery Preferences & Followed Lakes */}
            <form
              onSubmit={handleSave}
              className="space-y-6 rounded-lg border border-border-default bg-bg-surface p-6"
            >
              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-text-primary">
                  {t("notifications.channels")}
                </h2>
                <div className="flex flex-col gap-3">
                  <Checkbox
                    label={t("notifications.emailAlerts")}
                    checked={email}
                    onCheckedChange={(v) => setEmail(Boolean(v))}
                  />
                  <Checkbox
                    label={t("notifications.inSiteAlerts")}
                    checked={inSite}
                    onCheckedChange={(v) => setInSite(Boolean(v))}
                  />
                  <Checkbox
                    label={t("notifications.telegramAlerts")}
                    checked={telegramEnabled}
                    onCheckedChange={(v) => setTelegramEnabled(Boolean(v))}
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-border-default pt-5">
                <h2 className="font-display text-lg font-semibold text-text-primary">
                  {t("notifications.digestFrequency")}
                </h2>
                <RadioGroup
                  value={digest}
                  onValueChange={(v) =>
                    setDigest(v === "daily" ? "daily" : "instant")
                  }
                  aria-label={t("notifications.digestFrequency")}
                  className="flex flex-col gap-3"
                >
                  <RadioItem
                    value="instant"
                    label={t("notifications.instantAlerts")}
                  />
                  <RadioItem
                    value="daily"
                    label={t("notifications.dailyDigest")}
                  />
                </RadioGroup>
              </div>

              <div className="space-y-3 border-t border-border-default pt-5">
                <h2 className="font-display text-lg font-semibold text-text-primary">
                  {t("notifications.followedTitle")}
                </h2>
                <div className="flex flex-col gap-3">
                  {waterBodies.map((wb) => (
                    <Toggle
                      key={wb.id}
                      label={`${wb.name} (${wb.location})`}
                      checked={followedIds.has(wb.id)}
                      onCheckedChange={(checked) =>
                        void handleToggleLake(wb.id, checked)
                      }
                    />
                  ))}
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-status-critical-fg/30 bg-status-critical-bg px-3 py-2 text-xs font-medium text-status-critical-fg"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 border-t border-border-default pt-5">
                <Button type="submit" variant="primary" loading={saving}>
                  {saving ? t("common.saving") : t("notifications.saveBtn")}
                </Button>
                {savedMsg && (
                  <span
                    role="status"
                    className="text-sm font-medium text-text-link"
                  >
                    {savedMsg}
                  </span>
                )}
              </div>
            </form>

            {/* Right: Telegram Channel & Personal Bot Connection */}
            <aside className="space-y-6">
              <div className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold text-text-primary">
                      {t("notifications.telegramBotTitle")}
                    </h2>
                    <p className="text-sm text-text-secondary">
                      {t("notifications.telegramBotDesc")}
                    </p>
                  </div>
                  <StatusBadge
                    status={
                      telegramLinked
                        ? "good"
                        : botConfigured === false
                          ? "nodata"
                          : "info"
                    }
                    label={
                      telegramLinked
                        ? "Connected"
                        : botConfigured === false
                          ? "Unavailable"
                          : "Not linked"
                    }
                  />
                </div>

                {telegramLinked ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-default bg-bg-page p-4">
                    <div className="min-w-0 text-sm text-text-primary">
                      <span className="font-medium">
                        {t("notifications.telegramConnected")}
                      </span>{" "}
                      {telegramUsername && (
                        <span className="font-mono text-xs text-text-secondary">
                          @{telegramUsername}
                        </span>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={linkBusy}
                      onClick={() => {
                        setUnlinkError(null);
                        setUnlinkOpen(true);
                      }}
                      className="min-h-[44px] md:min-h-[34px]"
                    >
                      <Unlink className="h-3.5 w-3.5" aria-hidden />
                      <span>{t("notifications.telegramUnlinkBtn")}</span>
                    </Button>
                  </div>
                ) : botConfigured === false ? (
                  <p className="rounded-lg border border-border-default bg-bg-page px-4 py-3 text-xs text-text-secondary">
                    {t("notifications.telegramNotConfigured")}
                  </p>
                ) : (
                  <div className="space-y-3 rounded-lg border border-border-default bg-bg-page p-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={linkBusy}
                        onClick={() => void handleGenerateTelegramLink()}
                        className="min-h-[44px] md:min-h-[34px]"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden />
                        <span>{t("notifications.telegramConnectBtn")}</span>
                      </Button>
                      {linkDeepUrl && (
                        <>
                          <a
                            href={linkDeepUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-bg-brand px-4 text-sm font-medium text-text-on-brand transition-colors hover:bg-bg-brand-strong md:min-h-[34px]"
                          >
                            <span>
                              {t("notifications.telegramOpenBotBtn", {
                                bot: botUsername ? `@${botUsername}` : "Telegram",
                              })}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            loading={linkBusy}
                            onClick={() => void handleRefreshTelegramStatus()}
                            className="min-h-[44px] md:min-h-[34px]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                            <span>{t("notifications.telegramRefreshBtn")}</span>
                          </Button>
                        </>
                      )}
                    </div>
                    {linkNotice && (
                      <p
                        role="status"
                        className="text-xs font-medium text-text-link"
                      >
                        {linkNotice}
                      </p>
                    )}
                  </div>
                )}

                {telegramLinked && linkNotice && (
                  <p role="status" className="text-xs font-medium text-text-link">
                    {linkNotice}
                  </p>
                )}
              </div>

              <div className="space-y-4 rounded-lg border border-border-default bg-bg-surface p-6">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold text-text-primary">
                    {t("notifications.telegramChannelTitle")}
                  </h2>
                  <p className="text-sm text-text-secondary">
                    {t("notifications.telegramChannelDesc")}
                  </p>
                </div>
                <TelegramJoinButton
                  variant="secondary"
                  label={t("notifications.telegramChannelBtn")}
                />
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Unlink Telegram confirmation modal */}
      <Dialog.Root
        open={unlinkOpen}
        onOpenChange={(open) => {
          if (!open && !linkBusy) {
            setUnlinkOpen(false);
            setUnlinkError(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-scrim)] backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-xl border border-border-default bg-bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <Dialog.Title className="font-display text-xl font-semibold text-text-primary">
                Unlink Telegram bot?
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close confirmation dialog"
                  disabled={linkBusy}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="text-sm text-text-secondary">
              You will stop receiving personal water-quality alerts via Telegram
              {telegramUsername ? ` (@${telegramUsername})` : ""} until you
              reconnect.
            </Dialog.Description>
            {unlinkError && (
              <p
                role="alert"
                className="rounded-lg border border-status-critical-fg/30 bg-status-critical-bg px-3 py-2 text-xs font-medium text-status-critical-fg"
              >
                {unlinkError}
              </p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Dialog.Close asChild>
                <Button variant="secondary" disabled={linkBusy}>
                  {t("common.cancel")}
                </Button>
              </Dialog.Close>
              <Button
                variant="destructive"
                loading={linkBusy}
                onClick={() => void executeUnlinkTelegram()}
              >
                {t("notifications.telegramUnlinkBtn")}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AppShell>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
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
      if (res.ok) {
        setFollowedIds((prev) => new Set([...prev, wbId]));
      }
    } else {
      const res = await fetch(
        `/api/follows?waterBodyId=${encodeURIComponent(wbId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setFollowedIds((prev) => {
          const copy = new Set(prev);
          copy.delete(wbId);
          return copy;
        });
      }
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
    try {
      const res = await fetch("/api/integrations/telegram/link");
      if (!res.ok) return;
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
    } finally {
      setLinkBusy(false);
    }
  };

  const handleUnlinkTelegram = async () => {
    setLinkBusy(true);
    setLinkNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/integrations/telegram/link", {
        method: "DELETE",
      });
      if (!res.ok) {
        setError(t("notifications.telegramUnlinkErr"));
        return;
      }
      setTelegramLinked(false);
      setTelegramUsername(null);
      setLinkDeepUrl(null);
      setLinkNotice(t("notifications.telegramUnlinkedNotice"));
    } catch {
      setError(t("notifications.errNetwork"));
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[720px] space-y-6 px-4 py-8 md:px-6">
        <div>
          <Link href="/alerts" className="text-sm font-medium text-text-link hover:underline">
            {t("notifications.backToAlerts")}
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold text-text-primary">
            {t("notifications.title")}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {t("notifications.subtitle")}
          </p>
        </div>

        <div className="flex flex-col gap-4 rounded-lg border border-border-default bg-bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              {t("notifications.telegramChannelTitle")}
            </h2>
            <p className="text-sm text-text-secondary">
              {t("notifications.telegramChannelDesc")}
            </p>
          </div>
          <TelegramJoinButton
            variant="primary"
            label={t("notifications.telegramChannelBtn")}
            className="shrink-0"
          />
        </div>

        {authLoading || (profile && (wbLoading || prefsLoading)) ? (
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
              <SkeletonBlock className="h-5 w-32" />
            </div>
            <div className="space-y-3 border-t border-border-default pt-5">
              <SkeletonBlock className="h-5 w-44" />
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4">
                  <SkeletonBlock className="h-4 w-48" />
                  <SkeletonBadge width="w-11" height="h-6" />
                </div>
              ))}
            </div>
            <SkeletonButton width="w-40" />
          </SkeletonRegion>
        ) : !profile ? (
          <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <p className="text-sm text-text-secondary">
              {t("notifications.signInPrompt")}
            </p>
            <Link
              href="/account?next=/settings/notifications"
              className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
            >
              {t("common.signIn")}
            </Link>
          </div>
        ) : (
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
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-text-primary">
                  {t("notifications.telegramBotTitle")}
                </h2>
                <p className="text-sm text-text-secondary">
                  {t("notifications.telegramBotDesc")}
                </p>
              </div>

              {telegramLinked ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-default bg-bg-page p-4">
                  <div className="text-sm text-text-primary">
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
                    loading={linkBusy}
                    onClick={() => void handleUnlinkTelegram()}
                  >
                    {t("notifications.telegramUnlinkBtn")}
                  </Button>
                </div>
              ) : botConfigured === false ? (
                <p className="text-xs text-text-secondary">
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
                    >
                      {t("notifications.telegramConnectBtn")}
                    </Button>
                    {linkDeepUrl && (
                      <>
                        <a
                          href={linkDeepUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center justify-center rounded-lg bg-bg-brand px-3.5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
                        >
                          {t("notifications.telegramOpenBotBtn", {
                            bot: botUsername ? `@${botUsername}` : "Telegram",
                          })}
                        </a>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          loading={linkBusy}
                          onClick={() => void handleRefreshTelegramStatus()}
                        >
                          {t("notifications.telegramRefreshBtn")}
                        </Button>
                      </>
                    )}
                  </div>
                  {linkNotice && (
                    <p role="status" className="text-xs font-medium text-text-link">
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

            <div className="space-y-3 border-t border-border-default pt-5">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                {t("notifications.digestFrequency")}
              </h2>
              <RadioGroup
                value={digest}
                onValueChange={(v) => setDigest(v === "daily" ? "daily" : "instant")}
                aria-label={t("notifications.digestFrequency")}
                className="flex flex-col gap-3"
              >
                <RadioItem value="instant" label={t("notifications.instantAlerts")} />
                <RadioItem value="daily" label={t("notifications.dailyDigest")} />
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
                    onCheckedChange={(checked) => void handleToggleLake(wb.id, checked)}
                  />
                ))}
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs text-status-critical-fg">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? t("common.saving") : t("notifications.saveBtn")}
              </Button>
              {savedMsg && (
                <span role="status" className="text-sm font-medium text-text-link">
                  {savedMsg}
                </span>
              )}
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}

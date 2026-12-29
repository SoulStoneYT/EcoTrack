"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/frontend/components/ui/Button";
import { Checkbox, RadioGroup, RadioItem } from "@/frontend/components/ui/Controls";
import { useUserRole } from "@/frontend/context/RoleContext";
import { useI18n } from "@/i18n";

export interface FollowModalProps {
  waterBodyId?: string;
  waterBodyName: string;
  triggerLabel?: string;
}

export function FollowModal({
  waterBodyId,
  waterBodyName,
  triggerLabel,
}: FollowModalProps) {
  const { profile } = useUserRole();
  const { t } = useI18n();
  const [open, setOpen] = React.useState(false);
  const [emailAlerts, setEmailAlerts] = React.useState(true);
  const [inSite, setInSite] = React.useState(true);
  const [telegramAlerts, setTelegramAlerts] = React.useState(true);
  const [digest, setDigest] = React.useState<"instant" | "daily">("instant");
  const [saved, setSaved] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!profile || !waterBodyId) return;
    let active = true;
    fetch("/api/follows")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            items?: {
              water_body_id: string;
              email_alerts: boolean;
              in_site_alerts: boolean;
              telegram_alerts?: boolean;
              digest_frequency: "instant" | "daily";
            }[];
          } | null
        ) => {
          if (!active || !data?.items) return;
          const match = data.items.find((f) => f.water_body_id === waterBodyId);
          if (match) {
            setSaved(true);
            setEmailAlerts(match.email_alerts);
            setInSite(match.in_site_alerts);
            setTelegramAlerts(match.telegram_alerts ?? true);
            setDigest(match.digest_frequency);
          }
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [profile, waterBodyId]);

  const handleSave = async () => {
    if (!profile) {
      setError(t("followModal.errSignIn"));
      return;
    }
    if (!waterBodyId) {
      setSaved(true);
      setOpen(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waterBodyId,
          emailAlerts,
          inSiteAlerts: inSite,
          telegramAlerts,
          digestFrequency: digest,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setError(err.error ?? t("followModal.errSave"));
        return;
      }
      setSaved(true);
      setOpen(false);
    } catch {
      setError(t("followModal.errNetwork"));
    } finally {
      setSaving(false);
    }
  };

  const handleUnfollow = async () => {
    if (!profile || !waterBodyId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/follows?waterBodyId=${encodeURIComponent(waterBodyId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setError(err.error ?? t("followModal.errSave"));
        return;
      }
      setSaved(false);
      setOpen(false);
    } catch {
      setError(t("followModal.errNetwork"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <Dialog.Trigger asChild>
        <Button variant={saved ? "primary" : "secondary"}>
          {saved ? t("followModal.following") : (triggerLabel ?? t("followModal.follow"))}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-scrim)] backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border-default bg-bg-surface p-6 shadow-lg md:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="font-display text-2xl font-semibold text-text-primary">
                {t("followModal.title", { name: waterBodyName })}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-text-secondary">
                {t("followModal.description")}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={t("common.closeDialog")}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer md:h-9 md:w-9"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </Dialog.Close>
          </div>

          {!profile ? (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-text-secondary">
                {t("followModal.signInPrompt", { name: waterBodyName })}
              </p>
              <div className="flex justify-end gap-3">
                <Dialog.Close asChild>
                  <Button variant="secondary">{t("common.cancel")}</Button>
                </Dialog.Close>
                <Link
                  href="/account"
                  className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
                >
                  {t("common.signIn")}
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-display text-base font-medium text-text-primary">
                    {t("notifications.channels")}
                  </h3>
                  <div className="flex flex-col">
                    <Checkbox
                      label={t("notifications.emailAlerts")}
                      checked={emailAlerts}
                      onCheckedChange={(v) => setEmailAlerts(Boolean(v))}
                    />
                    <Checkbox
                      label={t("notifications.inSiteAlerts")}
                      checked={inSite}
                      onCheckedChange={(v) => setInSite(Boolean(v))}
                    />
                    <Checkbox
                      label={t("notifications.telegramAlerts")}
                      checked={telegramAlerts}
                      onCheckedChange={(v) => setTelegramAlerts(Boolean(v))}
                    />
                    {telegramAlerts && (
                      <p className="-mt-1.5 pl-[38px] text-xs text-text-secondary">
                        Manage your bot link in{" "}
                        <Link
                          href="/settings/notifications"
                          onClick={() => setOpen(false)}
                          className="font-medium text-text-link underline underline-offset-2 hover:text-text-primary"
                        >
                          Notification settings
                        </Link>
                        .
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1 border-t border-border-default pt-4">
                  <h3 className="font-display text-base font-medium text-text-primary">
                    {t("notifications.digestFrequency")}
                  </h3>
                  <RadioGroup
                    value={digest}
                    onValueChange={(v) => setDigest(v === "daily" ? "daily" : "instant")}
                    aria-label={t("notifications.digestFrequency")}
                    className="flex flex-col"
                  >
                    <RadioItem value="instant" label={t("notifications.instantAlerts")} />
                    <RadioItem value="daily" label={t("notifications.dailyDigest")} />
                  </RadioGroup>
                </div>
              </div>

              {error && (
                <p role="alert" className="mt-4 text-xs text-status-critical-fg">
                  {error}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
                <div>
                  {saved && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={() => void handleUnfollow()}
                      className="min-h-[44px] text-status-critical-fg md:min-h-[34px]"
                    >
                      {t("followModal.unfollow")}
                    </Button>
                  )}
                </div>
                <div className="flex gap-3">
                  <Dialog.Close asChild>
                    <Button variant="secondary">{t("common.cancel")}</Button>
                  </Dialog.Close>
                  <Button
                    variant="primary"
                    loading={saving}
                    onClick={() => void handleSave()}
                  >
                    {saving ? t("common.saving") : t("followModal.saveAndFollow")}
                  </Button>
                </div>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

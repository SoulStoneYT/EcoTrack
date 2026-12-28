"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/frontend/components/ui/Button";
import { Checkbox, RadioGroup, RadioItem } from "@/frontend/components/ui/Controls";
import { useUserRole } from "@/frontend/context/RoleContext";

export interface FollowModalProps {
  waterBodyId?: string;
  waterBodyName: string;
  triggerLabel?: string;
}

export function FollowModal({
  waterBodyId,
  waterBodyName,
  triggerLabel = "Follow",
}: FollowModalProps) {
  const { profile } = useUserRole();
  const [open, setOpen] = React.useState(false);
  const [emailAlerts, setEmailAlerts] = React.useState(true);
  const [inSite, setInSite] = React.useState(true);
  const [digest, setDigest] = React.useState<"instant" | "daily">("instant");
  const [saved, setSaved] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!profile || !waterBodyId) return;
    let active = true;
    fetch("/api/follows")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: { water_body_id: string; email_alerts: boolean; in_site_alerts: boolean; digest_frequency: "instant" | "daily" }[] } | null) => {
        if (!active || !data?.items) return;
        const match = data.items.find((f) => f.water_body_id === waterBodyId);
        if (match) {
          setSaved(true);
          setEmailAlerts(match.email_alerts);
          setInSite(match.in_site_alerts);
          setDigest(match.digest_frequency);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [profile, waterBodyId]);

  const handleSave = async () => {
    if (!profile) {
      setError("Sign in first to follow water bodies and receive alerts.");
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
          digestFrequency: digest,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setError(err.error ?? "Could not save follow preference.");
        return;
      }
      setSaved(true);
      setOpen(false);
    } catch {
      setError("Network error while saving preference.");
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
      if (res.ok) {
        setSaved(false);
        setOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant={saved ? "primary" : "secondary"}>
          {saved ? "Following" : triggerLabel}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--overlay-scrim)] backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-bg-surface p-6 md:p-8 shadow-lg border border-border-default">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="font-display text-2xl font-semibold text-text-primary">
                Follow {waterBodyName}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-text-secondary">
                Choose notification channels and digest frequency.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </Dialog.Close>
          </div>

          {!profile ? (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-text-secondary">
                Sign in with your EcoTrack account to follow{" "}
                <strong className="text-text-primary">{waterBodyName}</strong>{" "}
                and receive threshold alerts.
              </p>
              <div className="flex justify-end gap-3">
                <Dialog.Close asChild>
                  <Button variant="secondary">Cancel</Button>
                </Dialog.Close>
                <Link
                  href="/account"
                  className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
                >
                  Sign in
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6 space-y-5">
                <div className="space-y-3">
                  <h3 className="font-display text-base font-medium text-text-primary">
                    Channels
                  </h3>
                  <div className="flex flex-col gap-3">
                    <Checkbox
                      label="Email alerts"
                      checked={emailAlerts}
                      onCheckedChange={(v) => setEmailAlerts(Boolean(v))}
                    />
                    <Checkbox
                      label="In-site notifications"
                      checked={inSite}
                      onCheckedChange={(v) => setInSite(Boolean(v))}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-display text-base font-medium text-text-primary">
                    Digest frequency
                  </h3>
                  <RadioGroup
                    value={digest}
                    onValueChange={(v) => setDigest(v === "daily" ? "daily" : "instant")}
                    aria-label="Digest frequency"
                    className="flex flex-col gap-3"
                  >
                    <RadioItem value="instant" label="Instant alerts" />
                    <RadioItem value="daily" label="Daily digest" />
                  </RadioGroup>
                </div>
              </div>

              {error && (
                <p role="alert" className="mt-4 text-xs text-status-critical-fg">
                  {error}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  {saved && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={() => void handleUnfollow()}
                    >
                      Unfollow
                    </Button>
                  )}
                </div>
                <div className="flex gap-3">
                  <Dialog.Close asChild>
                    <Button variant="secondary">Cancel</Button>
                  </Dialog.Close>
                  <Button
                    variant="primary"
                    loading={saving}
                    onClick={() => void handleSave()}
                  >
                    {saving ? "Saving..." : "Save & follow"}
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

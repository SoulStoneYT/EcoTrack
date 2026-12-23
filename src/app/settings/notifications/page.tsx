"use client";

import * as React from "react";
import Link from "next/link";
import {
  AppShell,
  Button,
  Checkbox,
  RadioGroup,
  RadioItem,
  Toggle,
} from "@/frontend/components";

export default function NotificationSettingsPage() {
  const [email, setEmail] = React.useState(true);
  const [inSite, setInSite] = React.useState(true);
  const [digest, setDigest] = React.useState("instant");
  const [powaiActive, setPowaiActive] = React.useState(true);
  const [viharActive, setViharActive] = React.useState(true);
  const [savedMsg, setSavedMsg] = React.useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(true);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[720px] space-y-6 px-4 py-8 md:px-6">
        <div>
          <Link href="/alerts" className="text-sm font-medium text-text-link hover:underline">
            ← Back to My Alerts
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold text-text-primary">
            Notification Settings
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            Manage delivery channels, digest cadence, and per-water-body alerts.
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-lg border border-border-default bg-bg-surface p-6"
        >
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              Channels
            </h2>
            <div className="flex flex-col gap-3">
              <Checkbox
                label="Email alerts"
                checked={email}
                onCheckedChange={(v) => setEmail(Boolean(v))}
              />
              <Checkbox
                label="In-site notifications"
                checked={inSite}
                onCheckedChange={(v) => setInSite(Boolean(v))}
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border-default pt-5">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              Digest frequency
            </h2>
            <RadioGroup
              value={digest}
              onValueChange={setDigest}
              aria-label="Digest frequency"
              className="flex flex-col gap-3"
            >
              <RadioItem value="instant" label="Instant alerts" />
              <RadioItem value="daily" label="Daily digest" />
            </RadioGroup>
          </div>

          <div className="space-y-3 border-t border-border-default pt-5">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              Followed water bodies
            </h2>
            <div className="flex flex-col gap-3">
              <Toggle
                label="Powai Lake (Mumbai, Maharashtra)"
                checked={powaiActive}
                onCheckedChange={setPowaiActive}
              />
              <Toggle
                label="Vihar Lake (Mumbai, Maharashtra)"
                checked={viharActive}
                onCheckedChange={setViharActive}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button type="submit" variant="primary">
              Save preferences
            </Button>
            {savedMsg && (
              <span role="status" className="text-sm font-medium text-text-link">
                Preferences saved.
              </span>
            )}
          </div>
        </form>
      </div>
    </AppShell>
  );
}

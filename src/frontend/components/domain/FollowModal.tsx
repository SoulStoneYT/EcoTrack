"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/frontend/components/ui/Button";
import { Checkbox, RadioGroup, RadioItem } from "@/frontend/components/ui/Controls";

export interface FollowModalProps {
  waterBodyName: string;
  triggerLabel?: string;
}

export function FollowModal({
  waterBodyName,
  triggerLabel = "Follow",
}: FollowModalProps) {
  const [open, setOpen] = React.useState(false);
  const [emailAlerts, setEmailAlerts] = React.useState(true);
  const [inSite, setInSite] = React.useState(true);
  const [digest, setDigest] = React.useState("instant");
  const [saved, setSaved] = React.useState(false);

  const handleSave = () => {
    setSaved(true);
    setOpen(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant={saved ? "primary" : "secondary"}>
          {saved ? "Following" : triggerLabel}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[1px]" />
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
                onValueChange={setDigest}
                aria-label="Digest frequency"
                className="flex flex-col gap-3"
              >
                <RadioItem value="instant" label="Instant alerts" />
                <RadioItem value="daily" label="Daily digest" />
              </RadioGroup>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close asChild>
              <Button variant="secondary">Cancel</Button>
            </Dialog.Close>
            <Button variant="primary" onClick={handleSave}>
              Save &amp; follow
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

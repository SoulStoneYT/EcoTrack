"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, MailCheck } from "lucide-react";
import { createClient } from "@/backend/supabase/client";
import {
  AppShell,
  AuthCardSkeleton,
  Button,
  FormField,
  SkeletonBlock,
} from "@/frontend/components";
import { useI18n } from "@/i18n";

const RESEND_COOLDOWN_SEC = 60;

function ForgotPasswordContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const expiredLink = searchParams.get("error") === "expired";

  const [email, setEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [sentEmail, setSentEmail] = React.useState<string | null>(null);
  const [cooldown, setCooldown] = React.useState(0);
  const [error, setError] = React.useState<string | null>(
    expiredLink ? t("auth.forgotExpired") : null
  );

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const sendResetEmail = async (target: string) => {
    const cleanEmail = target.trim();
    if (!cleanEmail) return;

    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });

      if (err && (err.status === 429 || err.message.toLowerCase().includes("rate limit"))) {
        setError(t("auth.forgotRateLimit"));
        return;
      }

      // Anti-enumeration: always show the same neutral confirmation
      setSentEmail(cleanEmail);
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch {
      setError(t("auth.forgotAuthError"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendResetEmail(email);
  };

  return (
    <div className="mx-auto max-w-[520px] space-y-6 px-4 py-10 md:px-6 md:py-16">
      <Link
        href="/account"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-link hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        <span>{t("account.backToSignIn")}</span>
      </Link>

      {sentEmail ? (
        <div className="rounded-xl border border-border-default bg-bg-surface p-6 shadow-md space-y-5 md:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-status-good-bg text-status-good-fg">
            <MailCheck className="h-6 w-6" aria-hidden />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-text-primary">
              {t("account.checkEmailTitle")}
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              {t("auth.resetCheckEmail", { email: sentEmail })}
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-status-critical-bg px-4 py-2.5 text-sm text-status-critical-fg">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              variant="primary"
              disabled={submitting || cooldown > 0}
              onClick={() => void sendResetEmail(sentEmail)}
            >
              {submitting
                ? t("common.sending")
                : cooldown > 0
                  ? t("auth.resendResetCooldown", { seconds: cooldown })
                  : t("auth.resendResetLink")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSentEmail(null);
                setError(null);
              }}
            >
              {t("auth.useAnotherEmail")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border-default bg-bg-surface p-6 shadow-md space-y-5 md:p-8">
          <div>
            <h1 className="font-display text-2xl font-bold text-text-primary md:text-3xl">
              {t("auth.forgotTitle")}
            </h1>
            <p className="mt-1.5 text-sm text-text-secondary">
              {t("auth.forgotSubtitle")}
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-status-critical-bg px-4 py-2.5 text-sm text-status-critical-fg">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              id="forgot-email"
              label={t("account.emailLabel")}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.org"
              required
            />
            <Button type="submit" variant="primary" fullWidth disabled={submitting}>
              {submitting ? t("auth.sendingResetLink") : t("auth.sendResetLink")}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <AppShell>
      <React.Suspense
        fallback={
          <div className="mx-auto max-w-[520px] space-y-6 px-4 py-10 md:px-6 md:py-16">
            <SkeletonBlock className="h-4 w-32" />
            <AuthCardSkeleton fields={1} />
          </div>
        }
      >
        <ForgotPasswordContent />
      </React.Suspense>
    </AppShell>
  );
}

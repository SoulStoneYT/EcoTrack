"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/backend/supabase/client";
import {
  AppShell,
  Button,
  PasswordField,
  PasswordStrengthMeter,
} from "@/frontend/components";
import { useUserRole } from "@/frontend/context/RoleContext";
import { evaluatePassword } from "@/frontend/utils/password";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { refresh } = useUserRole();

  const [checkingSession, setCheckingSession] = React.useState(true);
  const [hasSession, setHasSession] = React.useState(false);

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [updated, setUpdated] = React.useState(false);

  const pwEval = React.useMemo(() => evaluatePassword(password), [password]);
  const confirmMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;

  React.useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (active) {
          setHasSession(Boolean(user));
        }
      } catch {
        if (active) {
          setHasSession(false);
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!pwEval.isStrong) {
      setError("Please choose a stronger password that meets all requirements.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(err.message);
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setUpdated(true);
      await refresh();
    } catch {
      setError("Could not update password right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[520px] px-4 py-10 md:px-6 md:py-16">
        {checkingSession ? (
          <div className="rounded-xl border border-border-default bg-bg-surface p-8 text-center text-sm text-text-secondary">
            Verifying reset link...
          </div>
        ) : updated ? (
          <div className="rounded-xl border border-border-default bg-bg-surface p-6 shadow-md space-y-5 md:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-status-good-bg text-status-good-fg">
              <CheckCircle2 className="h-6 w-6" aria-hidden />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-text-primary">
                Password updated
              </h1>
              <p className="text-sm text-text-secondary">
                Your new EcoTrack password is active and you are signed in.
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={() => router.push("/account")}
            >
              Go to my account
            </Button>
          </div>
        ) : !hasSession ? (
          <div className="rounded-xl border border-border-default bg-bg-surface p-6 shadow-md space-y-5 md:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-status-warning-bg text-status-warning-fg">
              <AlertCircle className="h-6 w-6" aria-hidden />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-text-primary">
                Reset link invalid or expired
              </h1>
              <p className="text-sm text-text-secondary">
                Open the latest password reset email link, or request a fresh link
                below.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/forgot-password"
                className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
              >
                Request new link
              </Link>
              <Link
                href="/account"
                className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
              >
                Back to sign in
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border-default bg-bg-surface p-6 shadow-md space-y-5 md:p-8">
            <div>
              <h1 className="font-display text-2xl font-bold text-text-primary md:text-3xl">
                Choose a new password
              </h1>
              <p className="mt-1.5 text-sm text-text-secondary">
                Pick a strong password you don&apos;t use anywhere else.
              </p>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-status-critical-bg px-4 py-2.5 text-sm text-status-critical-fg">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <PasswordField
                id="reset-new-password"
                label="New password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                required
              />
              <PasswordStrengthMeter password={password} evaluation={pwEval} />
              <PasswordField
                id="reset-confirm-password"
                label="Confirm new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                error={confirmMismatch ? "Passwords do not match." : undefined}
                required
              />
              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={submitting || !pwEval.isStrong || confirmPassword !== password}
              >
                {submitting ? "Updating password..." : "Update password"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}

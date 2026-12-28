"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { createClient } from "@/backend/supabase/client";
import {
  AppShell,
  AuthCardSkeleton,
  AuthDivider,
  Button,
  FilterChip,
  FormField,
  GoogleSignInButton,
  PasswordField,
  PasswordStrengthMeter,
  StatusBadge,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/frontend/components";
import { useUserRole } from "@/frontend/context/RoleContext";
import { evaluatePassword } from "@/frontend/utils/password";
import { getSafeNextPath } from "@/frontend/utils/safeRedirect";
import { profileLanguageToLocale, useI18n } from "@/i18n";

type Language = "English" | "हिन्दी" | "मराठी";

const RESEND_COOLDOWN_SEC = 60;

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"));
  const authErrorParam = searchParams.get("error");

  const { role, profile, loading, refresh, signOut, signOutAll } = useUserRole();
  const { t, tEnum, locale, setLocale } = useI18n();

  const [activeTab, setActiveTab] = React.useState<"signin" | "create">("signin");
  const [signInEmail, setSignInEmail] = React.useState("");
  const [signInPassword, setSignInPassword] = React.useState("");
  const [signUpName, setSignUpName] = React.useState("");
  const [signUpEmail, setSignUpEmail] = React.useState("");
  const [signUpPassword, setSignUpPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");

  // Signed-in Change Password state
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [pwSaving, setPwSaving] = React.useState(false);
  const [pwError, setPwError] = React.useState<string | null>(null);
  const [pwNotice, setPwNotice] = React.useState<string | null>(null);
  const [signingOutAll, setSigningOutAll] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(
    authErrorParam === "invalid_link"
      ? t("account.errInvalidLink")
      : null
  );
  const [notice, setNotice] = React.useState<string | null>(null);
  const [langSaving, setLangSaving] = React.useState(false);

  const [pendingVerifyEmail, setPendingVerifyEmail] = React.useState<string | null>(null);
  const [showUnverifiedResend, setShowUnverifiedResend] = React.useState(false);
  const [resendCooldown, setResendCooldown] = React.useState(0);
  const [resending, setResending] = React.useState(false);

  const pwEval = React.useMemo(
    () => evaluatePassword(signUpPassword),
    [signUpPassword]
  );
  const confirmMismatch =
    confirmPassword.length > 0 && confirmPassword !== signUpPassword;

  const newPwEval = React.useMemo(
    () => evaluatePassword(newPassword),
    [newPassword]
  );
  const newConfirmMismatch =
    confirmNewPassword.length > 0 && confirmNewPassword !== newPassword;

  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleResendConfirmation = async (targetEmail: string) => {
    if (!targetEmail.trim() || resendCooldown > 0) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.resend({
        type: "signup",
        email: targetEmail.trim(),
      });
      if (err) {
        setError(err.message);
        return;
      }
      setNotice(t("account.noticeResend"));
      setResendCooldown(RESEND_COOLDOWN_SEC);
    } catch {
      setError(t("account.errResend"));
    } finally {
      setResending(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setShowUnverifiedResend(false);
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.signInWithPassword({
        email: signInEmail.trim(),
        password: signInPassword,
      });
      if (err) {
        const msg = err.message.toLowerCase();
        if (msg.includes("invalid login credentials")) {
          // Neutral wording prevents account enumeration
          setError(t("account.errInvalidCreds"));
        } else if (msg.includes("email not confirmed")) {
          setError(t("account.errEmailNotConfirmed"));
          setShowUnverifiedResend(true);
        } else if (msg.includes("rate limit") || err.status === 429) {
          setError(t("account.errRateLimit"));
        } else {
          setError(err.message);
        }
        return;
      }
      setSignInPassword("");
      await refresh();
      if (nextPath) {
        router.push(nextPath);
      }
    } catch {
      setError(t("account.errReachAuth"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!pwEval.isStrong) {
      setError(t("account.errWeakPassword"));
      return;
    }
    if (signUpPassword !== confirmPassword) {
      setError(t("account.errPasswordMismatch"));
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const cleanEmail = signUpEmail.trim();
      const callbackTarget = nextPath ?? "/account";
      const { data, error: err } = await supabase.auth.signUp({
        email: cleanEmail,
        password: signUpPassword,
        options: {
          data: { full_name: signUpName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(callbackTarget)}`,
        },
      });
      if (err) {
        const msg = err.message.toLowerCase();
        if (msg.includes("rate limit") || err.status === 429) {
          setError(t("account.errRateLimitReq"));
        } else {
          setError(err.message);
        }
        return;
      }
      setSignUpPassword("");
      setConfirmPassword("");
      if (data.session) {
        await refresh();
        if (nextPath) {
          router.push(nextPath);
        }
      } else {
        setPendingVerifyEmail(cleanEmail);
        setResendCooldown(RESEND_COOLDOWN_SEC);
      }
    } catch {
      setError(t("account.errCreate"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwNotice(null);

    if (!newPwEval.isStrong) {
      setPwError(t("account.errNewWeakPassword"));
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError(t("account.errPasswordMismatch"));
      return;
    }

    setPwSaving(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (err) {
        setPwError(err.message);
        return;
      }
      setNewPassword("");
      setConfirmNewPassword("");
      setPwNotice(t("account.passwordUpdated"));
    } catch {
      setPwError(t("account.passwordUpdateError"));
    } finally {
      setPwSaving(false);
    }
  };

  const handleSignOutAll = async () => {
    setSigningOutAll(true);
    setError(null);
    setNotice(null);
    try {
      await signOutAll();
      setNotice(t("account.signedOutAll"));
    } catch {
      setError(t("account.signOutAllError"));
    } finally {
      setSigningOutAll(false);
    }
  };

  const handleLanguageChange = async (lang: Language) => {
    if (!profile) return;
    setLangSaving(true);
    setNotice(null);
    setError(null);
    try {
      const result = await setLocale(profileLanguageToLocale(lang), {
        persistProfile: true,
      });
      if (!result.ok) {
        setError(result.error ?? t("account.languageSaveError"));
        return;
      }
      setNotice(t("account.languageSaved", { lang }));
    } catch {
      setError(t("account.languageSaveError"));
    } finally {
      setLangSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[640px] space-y-6 px-4 py-8 md:px-6">
      {loading ? (
        <AuthCardSkeleton fields={2} />
      ) : pendingVerifyEmail && !profile ? (
        <div className="rounded-lg border border-border-default bg-bg-surface p-6 md:p-8 space-y-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-status-good-bg text-status-good-fg">
            <MailCheck className="h-6 w-6" aria-hidden />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-text-primary">
              {t("account.checkEmailTitle")}
            </h1>
            <p className="text-sm text-text-secondary leading-relaxed">
              {t("account.checkEmailDesc", { email: pendingVerifyEmail })}
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-status-critical-bg px-4 py-2.5 text-sm text-status-critical-fg">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-status-good-bg px-4 py-2.5 text-sm text-status-good-fg">
              {notice}
            </p>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              variant="primary"
              disabled={resending || resendCooldown > 0}
              onClick={() => void handleResendConfirmation(pendingVerifyEmail)}
            >
              {resending
                ? t("common.sending")
                : resendCooldown > 0
                  ? t("account.resendCooldown", { seconds: resendCooldown })
                  : t("account.resendBtn")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setPendingVerifyEmail(null);
                setActiveTab("signin");
                setSignInEmail(pendingVerifyEmail);
                setError(null);
                setNotice(null);
              }}
            >
              {t("account.backToSignIn")}
            </Button>
          </div>
        </div>
      ) : !profile ? (
        <div className="rounded-lg border border-border-default bg-bg-surface p-6 md:p-8 space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold text-text-primary">
              {t("account.title")}
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              {t("account.subtitle")}
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-lg bg-status-critical-bg px-4 py-2.5 text-sm text-status-critical-fg space-y-2">
              <p>{error}</p>
              {showUnverifiedResend && (
                <button
                  type="button"
                  disabled={resending || resendCooldown > 0}
                  onClick={() => void handleResendConfirmation(signInEmail)}
                  className="text-xs font-semibold underline hover:no-underline disabled:opacity-60 cursor-pointer"
                >
                  {resending
                    ? t("account.sendingVerify")
                    : resendCooldown > 0
                      ? t("account.resendAvailableIn", { seconds: resendCooldown })
                      : t("account.resendConfirm")}
                </button>
              )}
            </div>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-status-good-bg px-4 py-2.5 text-sm text-status-good-fg">
              {notice}
            </p>
          )}

          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as "signin" | "create");
              setError(null);
              setNotice(null);
              setShowUnverifiedResend(false);
            }}
          >
            <TabsList>
              <TabsTrigger value="signin">{t("account.signInTab")}</TabsTrigger>
              <TabsTrigger value="create">{t("account.createTab")}</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="pt-5">
              <form onSubmit={handleSignIn} className="space-y-4">
                <FormField
                  id="signin-email"
                  label={t("account.emailLabel")}
                  type="email"
                  autoComplete="email"
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="citizen@ecotrack.org"
                  required
                />
                <PasswordField
                  id="signin-password"
                  label={t("account.passwordLabel")}
                  autoComplete="current-password"
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  placeholder="••••••••"
                  labelTrailing={
                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-text-link hover:underline"
                    >
                      {t("account.forgotPassword")}
                    </Link>
                  }
                  required
                />
                <Button type="submit" variant="primary" fullWidth disabled={submitting}>
                  {submitting ? t("account.signingIn") : t("account.signInTab")}
                </Button>
                <AuthDivider />
                <GoogleSignInButton
                  nextPath={nextPath}
                  onError={(msg) => setError(msg)}
                />
              </form>
            </TabsContent>

            <TabsContent value="create" className="pt-5">
              <form onSubmit={handleSignUp} className="space-y-4">
                <FormField
                  id="signup-name"
                  label={t("account.fullNameLabel")}
                  autoComplete="name"
                  value={signUpName}
                  onChange={(e) => setSignUpName(e.target.value)}
                  placeholder="Aarav Kulkarni"
                  required
                />
                <FormField
                  id="signup-email"
                  label={t("account.emailLabel")}
                  type="email"
                  autoComplete="email"
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  placeholder="aarav@ecotrack.org"
                  required
                />
                <PasswordField
                  id="signup-password"
                  label={t("account.passwordLabel")}
                  autoComplete="new-password"
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder={t("account.passwordPlaceholder")}
                  required
                />
                <PasswordStrengthMeter
                  password={signUpPassword}
                  evaluation={pwEval}
                />
                <PasswordField
                  id="signup-confirm-password"
                  label={t("account.confirmPasswordLabel")}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t("account.confirmPlaceholder")}
                  error={confirmMismatch ? t("account.errPasswordMismatch") : undefined}
                  required
                />
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  disabled={submitting || !pwEval.isStrong || confirmPassword !== signUpPassword}
                >
                  {submitting ? t("account.creatingAccount") : t("account.createTab")}
                </Button>
                <AuthDivider />
                <GoogleSignInButton
                  nextPath={nextPath}
                  label={t("account.signUpGoogle")}
                  onError={(msg) => setError(msg)}
                />
              </form>
            </TabsContent>
          </Tabs>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border-default bg-bg-surface p-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-text-primary">
                {t("account.profileTitle")}
              </h1>
              <p className="text-sm text-text-secondary">
                {profile.full_name ? `${profile.full_name} · ` : ""}
                {profile.email}
              </p>
            </div>
            <Button variant="secondary" onClick={() => void signOut()}>
              {t("common.signOut")}
            </Button>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-status-critical-bg px-4 py-2.5 text-sm text-status-critical-fg">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-status-good-bg px-4 py-2.5 text-sm text-status-good-fg">
              {notice}
            </p>
          )}

          <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-2">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              {t("account.assignedRole")}
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge
                status={role === "Admin" ? "info" : role === "Technician" ? "warning" : "good"}
                label={tEnum("role", role)}
              />
              <span className="text-xs text-text-secondary">
                {t("account.roleNote")}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              {t("account.languageTitle")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {(["English", "हिन्दी", "मराठी"] as Language[]).map((lang) => (
                <FilterChip
                  key={lang}
                  lang={profileLanguageToLocale(lang)}
                  active={locale === profileLanguageToLocale(lang)}
                  disabled={langSaving}
                  onClick={() => void handleLanguageChange(lang)}
                >
                  {lang}
                </FilterChip>
              ))}
            </div>
          </div>

          {/* Security: Change Password & Active Sessions */}
          <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-text-primary">
                {t("account.securityTitle")}
              </h2>
              <p className="mt-0.5 text-sm text-text-secondary">
                {t("account.securityDesc")}
              </p>
            </div>

            {pwError && (
              <p role="alert" className="rounded-lg bg-status-critical-bg px-4 py-2.5 text-sm text-status-critical-fg">
                {pwError}
              </p>
            )}
            {pwNotice && (
              <p role="status" className="rounded-lg bg-status-good-bg px-4 py-2.5 text-sm text-status-good-fg">
                {pwNotice}
              </p>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <PasswordField
                id="profile-new-password"
                label={t("account.newPasswordLabel")}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t("account.passwordPlaceholder")}
                required
              />
              {newPassword.length > 0 && (
                <PasswordStrengthMeter
                  password={newPassword}
                  evaluation={newPwEval}
                />
              )}
              <PasswordField
                id="profile-confirm-password"
                label={t("account.confirmNewPasswordLabel")}
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder={t("account.confirmNewPlaceholder")}
                error={newConfirmMismatch ? t("account.errPasswordMismatch") : undefined}
                required
              />
              <Button
                type="submit"
                variant="primary"
                disabled={pwSaving || !newPwEval.isStrong || confirmNewPassword !== newPassword}
              >
                {pwSaving ? t("account.updatingPasswordBtn") : t("account.updatePasswordBtn")}
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
              <div className="text-xs text-text-secondary">
                {t("account.sessionsHint")}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={signingOutAll}
                onClick={() => void handleSignOutAll()}
              >
                {signingOutAll ? `${t("common.signOut")}...` : t("account.signOutAllBtn")}
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              {t("account.shortcutsTitle")}
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/report-issue"
                className="text-sm font-medium text-text-link hover:underline"
              >
                {t("account.shortcutReport")}
              </Link>
              <Link
                href="/settings/notifications"
                className="text-sm font-medium text-text-link hover:underline"
              >
                {t("account.shortcutNotifications")}
              </Link>
              {(role === "Technician" || role === "Admin") && (
                <Link
                  href="/technician"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  {t("account.shortcutTechnician")}
                </Link>
              )}
              {role === "Admin" && (
                <Link
                  href="/admin"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  {t("account.shortcutAdmin")}
                </Link>
              )}
              {role === "Admin" && (
                <Link
                  href="/admin/users"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  {t("account.shortcutUsers")}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <AppShell>
      <React.Suspense
        fallback={
          <div className="mx-auto max-w-[640px] px-4 py-8 md:px-6">
            <AuthCardSkeleton fields={2} />
          </div>
        }
      >
        <AccountContent />
      </React.Suspense>
    </AppShell>
  );
}

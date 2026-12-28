"use client";

import * as React from "react";
import { createClient } from "@/backend/supabase/client";
import { getSafeNextPath } from "@/frontend/utils/safeRedirect";
import { useI18n } from "@/i18n";

export interface GoogleSignInButtonProps {
  /** Safe same-origin path to return to after OAuth completes. Defaults to "/account". */
  nextPath?: string | null;
  label?: string;
  onError?: (message: string) => void;
  className?: string;
}

/**
 * Shared "Continue with Google" OAuth button powered by Supabase Auth
 * and EcoTrack's `/auth/callback` PKCE route.
 */
export function GoogleSignInButton({
  nextPath,
  label,
  onError,
  className = "",
}: GoogleSignInButtonProps) {
  const { t } = useI18n();
  const [loading, setLoading] = React.useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const target = getSafeNextPath(nextPath) ?? "/account";
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(target)}`,
        },
      });
      if (error) {
        onError?.(error.message);
        setLoading(false);
      }
    } catch {
      onError?.(t("account.googleError"));
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={loading}
      className={[
        "inline-flex h-[42px] w-full items-center justify-center gap-2.5 rounded-lg border border-border-default bg-bg-surface px-4 text-sm font-medium text-text-primary transition-colors",
        "hover:bg-bg-subtle hover:border-border-strong",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-primary focus-visible:ring-offset-2",
        "disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer",
        className,
      ].join(" ")}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden
        className="shrink-0"
      >
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      <span>{loading ? t("account.redirectingGoogle") : (label ?? t("account.continueGoogle"))}</span>
    </button>
  );
}

/** Subtle horizontal "or" divider used between email/password and OAuth buttons. */
export function AuthDivider({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div className="relative flex items-center py-1" role="separator">
      <div className="flex-1 border-t border-border-default" />
      <span className="px-3 text-xs font-medium uppercase tracking-[0.5px] text-text-secondary">
        {label ?? t("common.or")}
      </span>
      <div className="flex-1 border-t border-border-default" />
    </div>
  );
}

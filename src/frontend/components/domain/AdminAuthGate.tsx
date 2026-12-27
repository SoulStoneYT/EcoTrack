"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/backend/supabase/client";
import { Button } from "@/frontend/components/ui/Button";
import { FormField } from "@/frontend/components/ui/Inputs";
import { PasswordField } from "@/frontend/components/ui/PasswordField";
import {
  AuthDivider,
  GoogleSignInButton,
} from "@/frontend/components/ui/GoogleSignInButton";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import {
  DataTableSkeleton,
  InspectorDrawerSkeleton,
  StatCardSkeleton,
} from "@/frontend/components/skeletons/DomainSkeletons";
import {
  SkeletonBlock,
  SkeletonRegion,
} from "@/frontend/components/skeletons/SkeletonPrimitives";
import { useUserRole } from "@/frontend/context/RoleContext";

/**
 * Route guard for `/admin/*` pages backed by real Supabase Auth and `public.profiles.role`.
 * Note: API endpoints and Postgres RLS enforce authorization independently server-side.
 */
export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const { role, profile, loading, refresh, signOut } = useUserRole();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (loading) {
    return (
      <AppShell>
        <AdminNav />
        <SkeletonRegion
          label="Verifying administrator session"
          className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20"
        >
          <SkeletonBlock className="h-9 w-56" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
            <DataTableSkeleton columns={4} rows={5} label="Loading admin console" />
            <InspectorDrawerSkeleton />
          </div>
        </SkeletonRegion>
      </AppShell>
    );
  }

  if (profile && role === "Admin") {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        const msg = signInError.message.toLowerCase();
        if (msg.includes("invalid login credentials")) {
          setError("Invalid email or password.");
        } else if (msg.includes("email not confirmed")) {
          setError("Please verify your email address before signing in.");
        } else {
          setError(signInError.message);
        }
        return;
      }

      await refresh();
      setPassword("");
    } catch {
      setError("Could not connect to authentication service.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      id="main-content"
      className="mx-auto flex w-full min-w-0 max-w-[460px] flex-col items-center justify-center overflow-x-hidden px-4 py-10 sm:py-16"
    >
      <div className="w-full min-w-0 rounded-xl border border-border-default bg-bg-surface p-4 shadow-md space-y-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.5px] text-text-link">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
          <span className="min-w-0 break-words">Role-Protected Workspace</span>
        </div>

        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-text-primary break-words">
            Admin Access Required
          </h1>
          <p className="mt-1 text-sm text-text-secondary break-words">
            {profile ? (
              <>
                Signed in as{" "}
                <strong className="text-text-primary">{profile.email}</strong>{" "}
                with role <strong className="text-text-primary">{role}</strong>.
                An Admin role in <code className="font-mono text-xs">profiles</code>{" "}
                is required.
              </>
            ) : (
              "Sign in with an authorized EcoTrack Admin account to access fleet, review queues, and audit logs."
            )}
          </p>
        </div>

        {profile ? (
          <Button variant="secondary" fullWidth onClick={() => void signOut()}>
            Sign out and switch account
          </Button>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              id="admin-gate-email"
              label="Admin email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ecotrack.org"
              required
            />
            <PasswordField
              id="admin-gate-password"
              label="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              labelTrailing={
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-text-link hover:underline"
                >
                  Forgot password?
                </Link>
              }
              required
            />
            {error && (
              <p role="alert" className="text-xs font-medium text-status-critical-fg">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" fullWidth loading={submitting}>
              {submitting ? "Signing in..." : "Sign in to Admin Console"}
            </Button>
            <AuthDivider />
            <GoogleSignInButton
              nextPath="/admin"
              onError={(msg) => setError(msg)}
            />
          </form>
        )}
      </div>
    </main>
  );
}

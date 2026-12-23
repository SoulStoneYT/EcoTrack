"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/frontend/components/ui/Button";
import { FormField } from "@/frontend/components/ui/Inputs";
import { useUserRole } from "@/frontend/context/RoleContext";

/**
 * Route guard for `/admin/*` pages.
 * Allows immediate access when the active role is `Admin`; otherwise renders
 * a sign-in prompt that switches the client role context to `Admin`.
 */
export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const { role, setRole } = useUserRole();
  const [email, setEmail] = React.useState("admin@ecotrack.org");
  const [password, setPassword] = React.useState("••••••••");

  if (role === "Admin") {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto flex min-w-0 max-w-[460px] flex-col items-center justify-center px-4 py-10 sm:py-16">
      <div className="w-full min-w-0 rounded-xl border border-border-default bg-bg-surface p-5 shadow-md space-y-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.5px] text-text-link">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
          <span className="min-w-0 break-words">Role-Protected Workspace</span>
        </div>

        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">
            Admin Access Required
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Sign in with an Admin role to access EcoTrack fleet, review queues,
            and audit logs. Current role:{" "}
            <strong className="text-text-primary">{role}</strong>.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setRole("Admin");
          }}
          className="space-y-4"
        >
          <FormField
            id="admin-gate-email"
            label="Admin email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <FormField
            id="admin-gate-password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" fullWidth>
            Sign in to Admin Console
          </Button>
        </form>
      </div>
    </div>
  );
}

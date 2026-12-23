"use client";

import * as React from "react";
import Link from "next/link";
import {
  AppShell,
  Button,
  FilterChip,
  FormField,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/frontend/components";
import { useUserRole, type UserRole } from "@/frontend/context/RoleContext";

export default function AccountPage() {
  const [signedIn, setSignedIn] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [language, setLanguage] = React.useState<"English" | "हिन्दी" | "मराठी">(
    "English"
  );
  const { role, setRole } = useUserRole();

  return (
    <AppShell>
      <div className="mx-auto max-w-[640px] space-y-6 px-4 py-8 md:px-6">
        {!signedIn ? (
          <div className="rounded-lg border border-border-default bg-bg-surface p-6 md:p-8 space-y-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-text-primary">
                Account
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                Sign in to follow water bodies, manage alerts, and submit
                observations.
              </p>
            </div>

            <Tabs defaultValue="signin">
              <TabsList>
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="create">Create account</TabsTrigger>
              </TabsList>

              <TabsContent value="signin" className="pt-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSignedIn(true);
                  }}
                  className="space-y-4"
                >
                  <FormField
                    id="signin-email"
                    label="Email address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="citizen@ecotrack.org"
                    required
                  />
                  <FormField
                    id="signin-password"
                    label="Password"
                    type="password"
                    placeholder="••••••••"
                    required
                  />
                  <Button type="submit" variant="primary" fullWidth>
                    Sign in
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="create" className="pt-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSignedIn(true);
                  }}
                  className="space-y-4"
                >
                  <FormField
                    id="signup-name"
                    label="Full name"
                    placeholder="Aarav Kulkarni"
                    required
                  />
                  <FormField
                    id="signup-email"
                    label="Email address"
                    type="email"
                    placeholder="aarav@ecotrack.org"
                    required
                  />
                  <FormField
                    id="signup-password"
                    label="Password"
                    type="password"
                    placeholder="Minimum 8 characters"
                    required
                  />
                  <Button type="submit" variant="primary" fullWidth>
                    Create account
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border-default bg-bg-surface p-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-text-primary">
                  Profile &amp; Language
                </h1>
                <p className="text-sm text-text-secondary">
                  {email || "citizen@ecotrack.org"}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setSignedIn(false)}>
                Sign out
              </Button>
            </div>

            <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Active Role (Demo Switcher)
              </h2>
              <div className="flex flex-wrap gap-2">
                {(["Citizen", "Technician", "Admin"] as UserRole[]).map((r) => (
                  <FilterChip
                    key={r}
                    active={role === r}
                    onClick={() => setRole(r)}
                  >
                    {r}
                  </FilterChip>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Language preference
              </h2>
              <div className="flex flex-wrap gap-2">
                {(["English", "हिन्दी", "मराठी"] as const).map((lang) => (
                  <FilterChip
                    key={lang}
                    active={language === lang}
                    onClick={() => setLanguage(lang)}
                  >
                    {lang}
                  </FilterChip>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                Workspace Shortcuts
              </h2>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/report-issue"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  Submit community report →
                </Link>
                <Link
                  href="/technician"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  Technician Field Mode →
                </Link>
                <Link
                  href="/admin"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  Admin Console →
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

import Link from "next/link";
import { AppShell } from "@/frontend/components";

const ESSENTIAL_COOKIES = [
  {
    name: "Supabase Auth (sb-*)",
    purpose:
      "Keeps you signed in securely and validates access to protected account, follow, and admin routes.",
    duration: "Session / refreshed while active",
  },
  {
    name: "ecotrack-theme",
    purpose:
      "Remembers your light or dark theme preference across page reloads without flashing the wrong theme.",
    duration: "1 year",
  },
];

export default function PrivacyPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[960px] space-y-8 px-4 py-8 md:px-6">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Privacy &amp; Cookies
          </h1>
          <p className="text-base text-text-secondary">
            EcoTrack uses only essential cookies needed for sign-in and your
            theme preference. We do not use advertising or cross-site tracking
            cookies.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            Essential cookies we set
          </h2>
          <div className="divide-y divide-border-default rounded-lg border border-border-default bg-bg-surface">
            {ESSENTIAL_COOKIES.map((cookie) => (
              <div
                key={cookie.name}
                className="flex flex-col gap-2 p-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <div className="space-y-1">
                  <h3 className="font-mono text-sm font-bold text-text-primary">
                    {cookie.name}
                  </h3>
                  <p className="text-sm text-text-secondary">{cookie.purpose}</p>
                </div>
                <span className="shrink-0 text-xs text-text-secondary">
                  {cookie.duration}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-lg border border-border-default bg-bg-surface p-6">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            Privacy-first analytics
          </h2>
          <p className="text-sm leading-relaxed text-text-secondary">
            To understand which monitoring pages are most useful, EcoTrack logs
            aggregate page views containing only the route path, viewport bucket
            (mobile, tablet, or desktop), and active theme (light or dark). No
            tracking cookies, IP histories, or personally identifiable
            information are collected for analytics.
          </p>
        </section>

        <section className="space-y-3 rounded-lg border border-border-default bg-bg-surface p-6">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            Data disclaimer
          </h2>
          <p className="text-sm leading-relaxed text-text-secondary">
            Sensor readings and Sentinel-2 satellite observations are monitoring
            information, not a certification that water is safe for drinking or
            recreation.
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-sm font-medium">
            <Link
              href="/methods"
              className="text-text-link underline underline-offset-2 hover:text-text-primary"
            >
              Methods &amp; glossary
            </Link>
            <Link
              href="/account"
              className="text-text-link underline underline-offset-2 hover:text-text-primary"
            >
              Manage account
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

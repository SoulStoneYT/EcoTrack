import Link from "next/link";
import {
  AlertCard,
  AppShell,
  LakeCard,
  ReportCard,
} from "@/frontend/components";
import { ALERTS, REPORTS, WATER_BODIES } from "@/frontend/data/mock-ecotrack";

export default function DashboardPage() {
  const followed = WATER_BODIES.slice(0, 2);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
          {/* Main Column */}
          <div className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-display text-3xl font-bold text-text-primary">
                My Dashboard
              </h1>
              <Link
                href="/explore"
                className="inline-flex h-[42px] items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
              >
                + Add lake
              </Link>
            </div>

            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Followed water bodies (sorted by status)
              </h2>
              <div className="grid gap-6 sm:grid-cols-2">
                {followed.map((wb, idx) => (
                  <LakeCard
                    key={wb.id}
                    waterBody={wb}
                    variant={idx === 0 ? "elevated" : "default"}
                  />
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Saved reports
              </h2>
              <ReportCard report={REPORTS[0]} />
            </section>
          </div>

          {/* Right Alerts Panel */}
          <aside className="min-w-0 h-fit rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-text-primary">
                My Alerts
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Threshold, sudden-change &amp; recovery alerts
              </p>
            </div>

            <div className="space-y-3">
              {ALERTS.map((alert) => (
                <AlertCard key={alert.id} alert={alert} />
              ))}
            </div>

            <Link
              href="/settings/notifications"
              className="inline-flex h-[42px] w-full items-center justify-center rounded-lg border border-text-primary px-5 text-sm font-medium text-text-primary hover:bg-text-primary/5 transition-colors"
            >
              Notification settings
            </Link>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

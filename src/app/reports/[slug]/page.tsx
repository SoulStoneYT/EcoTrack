import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { AppShell, Button, ChartCard, ReadingCard } from "@/frontend/components";
import { REPORTS, WATER_BODIES } from "@/frontend/data/mock-ecotrack";

export function generateStaticParams() {
  return REPORTS.map((r) => ({ slug: r.slug }));
}

async function ReportDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = REPORTS.find((r) => r.slug === slug);
  if (!report) notFound();

  const lake = WATER_BODIES[0];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
      <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:gap-12">
        {/* Sticky Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <nav aria-label="Breadcrumb" className="text-sm text-text-secondary">
            <Link href="/" className="text-text-link hover:underline">
              Home
            </Link>{" "}
            /{" "}
            <Link href="/reports" className="text-text-link hover:underline">
              Reports
            </Link>{" "}
            / <span className="text-text-primary">{lake.name}</span>
          </nav>

          <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
            <h2 className="font-display text-base font-medium text-text-primary">
              Contents
            </h2>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li className="font-medium text-text-link">
                1. Executive summary
              </li>
              <li>2. Sensor readings (30d)</li>
              <li>3. Satellite &amp; water extent</li>
              <li>4. Methodology &amp; verification</li>
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <Button variant="primary" fullWidth>
              Download PDF
            </Button>
            <Button variant="secondary" fullWidth>
              Share report
            </Button>
          </div>
        </aside>

        {/* Main Report Article */}
        <article className="rounded-lg border border-border-default bg-bg-surface p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-text-primary sm:text-3xl">
              {report.title}
            </h1>
            <p className="text-sm text-text-secondary">
              {report.periodLabel} · {report.publishedAt}
            </p>
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-status-good-fg">
              <Check className="h-4 w-4" aria-hidden />
              <span>AI-assisted · numbers verified by system</span>
            </p>
          </div>

          <p className="text-lg leading-relaxed text-text-primary">
            Powai Lake remained within Good water quality thresholds for 94%
            of November 2026. Mean TDS held steady at 320 ppm and turbidity
            averaged 4.2 NTU, with one brief post-rain spike on 18 Nov that
            resolved within 6 hours.
          </p>

          <div className="grid gap-4 sm:grid-cols-3">
            {lake.readings.map((r) => (
              <ReadingCard key={r.parameter} reading={r} />
            ))}
          </div>

          <ChartCard title="30-day sensor trend" />
        </article>
      </div>
    </div>
  );
}

export default function ReportDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <AppShell>
      <Suspense fallback={<div className="mx-auto max-w-[1280px] px-4 py-8 text-sm text-text-secondary">Loading report...</div>}>
        <ReportDetailContent params={params} />
      </Suspense>
    </AppShell>
  );
}

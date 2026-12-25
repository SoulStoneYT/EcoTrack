import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { AppShell, ChartCard, ReadingCard } from "@/frontend/components";
import { ReportActions } from "@/frontend/components/domain/ReportActions";
import { getReportBySlug } from "@/backend/services/reports";
import { listWaterBodies } from "@/backend/services/waterBodies";

export const instant = false;

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getReportBySlug(slug);
  if (!report) notFound();

  const waterBodies = await listWaterBodies();
  const lake =
    waterBodies.find((wb) => wb.id === report.waterBodyId) ?? waterBodies[0];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 xl:px-20">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:gap-12">
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <nav aria-label="Breadcrumb" className="text-sm text-text-secondary">
              <Link href="/" className="text-text-link hover:underline">
                Home
              </Link>{" "}
              /{" "}
              <Link href="/reports" className="text-text-link hover:underline">
                Reports
              </Link>{" "}
              / <span className="text-text-primary">{report.waterBodyName}</span>
            </nav>

            <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
              <h2 className="font-display text-base font-medium text-text-primary">
                Contents
              </h2>
              <nav aria-label="Report sections">
                <ul className="space-y-2 text-sm text-text-secondary">
                  <li>
                    <a
                      href="#executive-summary"
                      className="text-text-link hover:underline"
                    >
                      1. Executive summary
                    </a>
                  </li>
                  <li>
                    <a
                      href="#sensor-readings"
                      className="hover:text-text-link hover:underline"
                    >
                      2. Sensor readings (30d)
                    </a>
                  </li>
                  <li>
                    <a
                      href="#satellite-extent"
                      className="hover:text-text-link hover:underline"
                    >
                      3. Satellite &amp; water extent
                    </a>
                  </li>
                  <li>
                    <a
                      href="#methodology-verification"
                      className="hover:text-text-link hover:underline"
                    >
                      4. Methodology &amp; verification
                    </a>
                  </li>
                </ul>
              </nav>
            </div>

            <ReportActions title={report.title} waterBodySlug={lake?.slug} />
          </aside>

          <article className="rounded-lg border border-border-default bg-bg-surface p-6 md:p-8 space-y-8">
            <section id="executive-summary" className="scroll-mt-24 space-y-4">
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-bold text-text-primary sm:text-3xl">
                  {report.title}
                </h1>
                <p className="text-sm text-text-secondary">
                  {report.periodLabel} · {report.publishedAt}
                  {lake ? (
                    <>
                      {" · "}
                      <Link
                        href={`/water-bodies/${lake.slug}`}
                        className="text-text-link hover:underline"
                      >
                        View {lake.name}
                      </Link>
                    </>
                  ) : null}
                </p>
                {report.verifiedBySystem && (
                  <p className="inline-flex items-center gap-1.5 text-sm font-medium text-status-good-fg">
                    <Check className="h-4 w-4" aria-hidden />
                    <span>AI-assisted · numbers verified by system</span>
                  </p>
                )}
              </div>

              <p className="text-lg leading-relaxed text-text-primary">
                {report.contentMd || report.summary}
              </p>
            </section>

            <section
              id="sensor-readings"
              className="scroll-mt-24 space-y-4 border-t border-border-default pt-6"
            >
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Sensor readings (30d)
              </h2>
              {lake && lake.readings.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-3">
                  {lake.readings.map((r) => (
                    <ReadingCard key={r.parameter} reading={r} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-secondary">
                  No direct IoT sensor readings are attached to this water body.
                </p>
              )}

              <ChartCard
                title="30-day sensor trend"
                waterBodySlug={lake?.slug}
              />
            </section>

            <section
              id="satellite-extent"
              className="scroll-mt-24 space-y-3 border-t border-border-default pt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-text-primary">
                  Satellite &amp; water extent
                </h2>
                <Link
                  href="/satellite"
                  className="text-sm font-medium text-text-link hover:underline"
                >
                  Open satellite view
                </Link>
              </div>
              {lake ? (
                <dl className="grid gap-4 rounded-lg border border-border-default bg-bg-page p-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-text-secondary">Acquired</dt>
                    <dd className="mt-1 font-medium text-text-primary">
                      {lake.satellite.acquiredAt}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">Water extent</dt>
                    <dd className="mt-1 font-mono font-medium text-text-primary">
                      {lake.satellite.waterExtentHa}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">Cloud cover</dt>
                    <dd className="mt-1 font-mono font-medium text-text-primary">
                      {lake.satellite.cloudCoverPct}%
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-text-secondary">
                  No satellite observation summary is attached to this report.
                </p>
              )}
            </section>

            <section
              id="methodology-verification"
              className="scroll-mt-24 space-y-3 border-t border-border-default pt-6"
            >
              <h2 className="font-display text-xl font-semibold text-text-primary">
                Methodology &amp; verification
              </h2>
              <p className="text-sm leading-relaxed text-text-secondary">
                {report.verifiedBySystem
                  ? "Numeric figures in this summary are cross-checked against recorded sensor and satellite datasets before publication. Readings are monitoring information, not a certification that water is safe."
                  : "This summary compiles recorded sensor and satellite observations. Readings are monitoring information, not a certification that water is safe."}
              </p>
              <Link
                href="/methods"
                className="inline-flex text-sm font-medium text-text-link hover:underline"
              >
                Read methods and glossary
              </Link>
            </section>
          </article>
        </div>
      </div>
    </AppShell>
  );
}

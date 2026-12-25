import {
  AppShell,
  ReportCard,
  ReportGeneratorCard,
} from "@/frontend/components";
import { listPublishedReports } from "@/backend/services/reports";
import { listWaterBodies } from "@/backend/services/waterBodies";

export const instant = false;

export default async function ReportsListPage() {
  const [reports, waterBodies] = await Promise.all([
    listPublishedReports(),
    listWaterBodies(),
  ]);

  const lakeOptions = waterBodies.map((wb) => ({
    slug: wb.slug,
    name: wb.name,
    wqi: wb.wqi,
    location: wb.location,
  }));

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Reports Archive
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            Download on-demand AI-summarized PDF reports for any lake or browse
            published monthly summaries verified against sensor and satellite
            records.
          </p>
        </div>

        <ReportGeneratorCard waterBodies={lakeOptions} />

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-text-primary">
            Published Monthly Reports
          </h2>
          {reports.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2">
              {reports.map((rep) => (
                <ReportCard key={rep.id} report={rep} />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
              No published monthly reports yet. Use the generator above to
              download a report for any lake anytime.
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

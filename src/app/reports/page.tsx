import { AppShell, ReportCard } from "@/frontend/components";
import { REPORTS } from "@/frontend/data/mock-ecotrack";

export default function ReportsListPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Reports Archive
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            Monthly AI-assisted water quality summaries verified against sensor
            and satellite records.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {REPORTS.map((rep) => (
            <ReportCard key={rep.id} report={rep} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}

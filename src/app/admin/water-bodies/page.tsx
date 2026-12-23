import Link from "next/link";
import { AppShell, DataTable, StatusBadge } from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import { WATER_BODIES, type WaterBody } from "@/frontend/data/mock-ecotrack";

export const instant = false;

export default function AdminWaterBodiesPage() {
  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Water Bodies Registry
          </h1>
          <Link
            href="/explore"
            className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
          >
            + Add water body
          </Link>
        </div>

        <DataTable<WaterBody>
          caption="Admin water bodies registry"
          rows={WATER_BODIES}
          rowKey={(wb) => wb.id}
          columns={[
            {
              key: "name",
              header: "Water Body",
              render: (wb) => (
                <span className="font-medium">
                  {wb.name} · {wb.location}
                </span>
              ),
            },
            {
              key: "node",
              header: "Assigned Node",
              render: (wb) => (
                <span className="font-mono text-xs text-text-secondary">
                  {wb.nodeId ?? "Satellite only"}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (wb) => <StatusBadge status={wb.status} />,
            },
            {
              key: "thresholds",
              header: "Thresholds",
              render: () => (
                <span className="text-xs text-text-secondary">
                  TDS &lt; 500 ppm · Turb &lt; 5 NTU
                </span>
              ),
            },
          ]}
        />
      </div>
    </AppShell>
  );
}

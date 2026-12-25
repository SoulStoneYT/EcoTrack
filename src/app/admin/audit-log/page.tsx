import { AppShell, DataTable, StatusBadge } from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import { listAuditEvents } from "@/backend/services/audit";
import type { AuditEvent } from "@/frontend/data/mock-ecotrack";

export const instant = false;

export default async function AdminAuditLogPage() {
  const events = await listAuditEvents(100);

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Admin Audit Log
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Immutable record of sensor calibrations, threshold changes &amp;
            report approvals.
          </p>
        </div>

        <DataTable<AuditEvent>
          caption="Admin audit log"
          rows={events}
          rowKey={(e) => e.id}
          columns={[
            { key: "event", header: "Event", render: (e) => e.event },
            {
              key: "target",
              header: "Target",
              render: (e) => (
                <span className="font-mono text-xs">{e.target}</span>
              ),
            },
            { key: "actor", header: "Actor", render: (e) => e.actor },
            {
              key: "severity",
              header: "Category",
              render: (e) => <StatusBadge status={e.severity} />,
            },
            {
              key: "timestamp",
              header: "Timestamp",
              render: (e) => (
                <span className="text-xs text-text-secondary">
                  {e.timestamp}
                </span>
              ),
            },
          ]}
        />
      </div>
    </AppShell>
  );
}

import { AppShell, DataTable, StatusBadge } from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import { ESP32_NODES, type Esp32Node } from "@/frontend/data/mock-ecotrack";

const SAMPLE_PAYLOAD = `{
  "node_id": "esp32-powai-n02",
  "water_body": "powai-lake",
  "tds_ppm": 320,
  "turbidity_ntu": 4.2,
  "temp_c": 26.4,
  "rssi_dbm": -64,
  "battery_v": 3.92,
  "fw": "v1.4.2",
  "ts": "2026-12-22T09:42:00Z"
}`;

export const instant = false;

export default function AdminIngestionPage() {
  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            ESP32 Ingestion &amp; Validation Monitor
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Live telemetry packets, schema validation, and offline buffer sync
            status.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <div className="min-w-0">
            <DataTable<Esp32Node>
              caption="ESP32 ingestion packets"
              rows={ESP32_NODES}
              rowKey={(n) => n.id}
              columns={[
                {
                  key: "id",
                  header: "Node",
                  render: (n) => (
                    <span className="font-mono text-sm font-medium">
                      {n.id}
                    </span>
                  ),
                },
                {
                  key: "waterBody",
                  header: "Water Body",
                  render: (n) => n.waterBodyName,
                },
                {
                  key: "status",
                  header: "Validation",
                  render: (n) => (
                    <StatusBadge
                      status={n.status === "good" ? "good" : n.status}
                      label={n.status === "good" ? "Valid JSON" : "Buffered"}
                    />
                  ),
                },
                {
                  key: "seen",
                  header: "Last Packet",
                  render: (n) => (
                    <span className="text-xs text-text-secondary">
                      {n.lastSeen}
                    </span>
                  ),
                },
              ]}
            />
          </div>

          <aside className="min-w-0 rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-text-primary">
                ESP32 Payload Detail
              </h2>
              <StatusBadge status="good" label="Schema OK" />
            </div>

            <pre className="overflow-x-auto rounded-lg bg-bg-subtle p-4 font-mono text-xs leading-relaxed text-text-primary">
              <code>{SAMPLE_PAYLOAD}</code>
            </pre>

            <div className="space-y-1 text-xs text-text-secondary">
              <p className="text-text-link font-medium">
                ✓ Timestamp monotonic · Ranges within sensor bounds
              </p>
              <p>✓ HMAC signature verified</p>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}

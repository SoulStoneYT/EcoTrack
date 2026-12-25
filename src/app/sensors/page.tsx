import { AppShell, ESP32NodeCard } from "@/frontend/components";
import { listEsp32Nodes } from "@/backend/services/nodes";

export const instant = false;

export default async function PublicSensorStatusPage() {
  const nodes = await listEsp32Nodes();

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Public Sensor Status
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            Live uptime, signal strength, battery voltage, and calibration dates
            for active ESP32 nodes.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {nodes.map((node) => (
            <ESP32NodeCard key={node.id} node={node} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}

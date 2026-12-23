import { AppShell, StatusBadge } from "@/frontend/components";
import type { WaterStatus } from "@/frontend/data/mock-ecotrack";

const RULES: { status: WaterStatus; rule: string }[] = [
  {
    status: "good",
    rule: "All measured parameters (TDS, turbidity, temperature) are within baseline range.",
  },
  {
    status: "warning",
    rule: "Possible anomaly under review or minor threshold exceedance; not yet a confirmed incident.",
  },
  {
    status: "critical",
    rule: "Sustained critical exceedance requiring immediate attention and field verification.",
  },
  {
    status: "nodata",
    rule: "Satellite-only or missing recent readings; not enough data to classify current water quality.",
  },
  {
    status: "offline",
    rule: "ESP32 sensor node has not reported for more than 6 hours; buffered readings sync on reconnect.",
  },
];

export default function MethodsPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[960px] space-y-6 px-4 py-8 md:px-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Methods &amp; Glossary
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            How EcoTrack classifies water status, sensor calibration, and
            derived satellite indicators.
          </p>
        </div>

        <div className="divide-y divide-border-default rounded-lg border border-border-default bg-bg-surface">
          {RULES.map((item) => (
            <div
              key={item.status}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:gap-6"
            >
              <div className="w-44 shrink-0">
                <StatusBadge status={item.status} />
              </div>
              <p className="text-sm text-text-secondary">{item.rule}</p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

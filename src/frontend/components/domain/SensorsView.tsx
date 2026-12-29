"use client";

import { AppShell, ESP32NodeCard } from "@/frontend/components";
import type { Esp32Node } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

export function SensorsView({ nodes }: { nodes: Esp32Node[] }) {
  const { t } = useI18n();

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            {t("sensors.title")}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {t("sensors.subtitle")}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {nodes.map((node) => (
            <ESP32NodeCard key={node.id} node={node} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}

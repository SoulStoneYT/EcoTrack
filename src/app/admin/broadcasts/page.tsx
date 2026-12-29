import { AppShell } from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import { listWaterBodies } from "@/backend/services/waterBodies";
import { AdminBroadcastsClient } from "./AdminBroadcastsClient";

export const instant = false;

export default async function AdminBroadcastsPage() {
  const waterBodies = await listWaterBodies();

  return (
    <AppShell>
      <AdminNav />
      <AdminBroadcastsClient
        waterBodies={waterBodies.map((wb) => ({
          id: wb.id,
          name: wb.name,
          slug: wb.slug,
          location: wb.location,
        }))}
      />
    </AppShell>
  );
}

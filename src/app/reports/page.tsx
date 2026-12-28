import { ReportsArchiveView } from "@/frontend/components/domain/ReportsArchiveView";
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

  return <ReportsArchiveView reports={reports} lakeOptions={lakeOptions} />;
}

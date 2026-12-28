import { notFound } from "next/navigation";
import { WaterBodyDetailView } from "@/frontend/components/domain/WaterBodyDetailView";
import { getWaterBodyBySlug } from "@/backend/services/waterBodies";
import {
  getLatestRemediationSteps,
  listAlerts,
  listComplianceChecks,
} from "@/backend/services/alerts";
import { listPublishedReports } from "@/backend/services/reports";
import { listSatelliteSeriesByWaterBody } from "@/backend/services/satellite";

export const instant = false;

export default async function WaterBodyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const wb = await getWaterBodyBySlug(slug);
  if (!wb) notFound();

  const [alerts, reports, satelliteSeries] = await Promise.all([
    listAlerts({ waterBodyId: wb.id, limit: 3 }),
    listPublishedReports(),
    listSatelliteSeriesByWaterBody(wb.id),
  ]);

  const relatedAlert = alerts[0];
  const [complianceChecks, remediationSteps] = relatedAlert
    ? await Promise.all([
        listComplianceChecks(relatedAlert.id),
        getLatestRemediationSteps(relatedAlert.id),
      ])
    : [[], []];
  const latestReport =
    reports.find((r) => r.waterBodyName === wb.name) ?? reports[0];

  return (
    <WaterBodyDetailView
      wb={wb}
      alerts={alerts}
      complianceChecks={complianceChecks}
      remediationSteps={remediationSteps}
      latestReport={latestReport}
      satelliteSeries={satelliteSeries}
    />
  );
}

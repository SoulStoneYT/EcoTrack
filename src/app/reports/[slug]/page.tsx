import { notFound } from "next/navigation";
import { ReportDetailView } from "@/frontend/components/domain/ReportDetailView";
import { getReportBySlug } from "@/backend/services/reports";
import { listWaterBodies } from "@/backend/services/waterBodies";

export const instant = false;

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getReportBySlug(slug);
  if (!report) notFound();

  const waterBodies = await listWaterBodies();
  const lake =
    waterBodies.find((wb) => wb.id === report.waterBodyId) ?? waterBodies[0];

  return <ReportDetailView report={report} lake={lake} />;
}

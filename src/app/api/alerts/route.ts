import { NextResponse } from "next/server";
import {
  getLatestRemediationSteps,
  listAlerts,
  listComplianceChecks,
} from "@/backend/services/alerts";

/** GET /api/alerts — Returns active alerts, CPCB/WHO compliance checks, and latest remediation plan. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const limitParam = Number(searchParams.get("limit") ?? "0");
  const waterBodyId = searchParams.get("waterBodyId") ?? undefined;

  const [alerts, complianceChecks, remediationPlan] = await Promise.all([
    listAlerts({
      waterBodyId,
      limit: Number.isFinite(limitParam) && limitParam > 0 ? limitParam : undefined,
    }),
    listComplianceChecks(),
    getLatestRemediationSteps(),
  ]);

  return NextResponse.json({ alerts, complianceChecks, remediationPlan });
}

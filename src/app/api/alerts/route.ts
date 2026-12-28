import { NextResponse } from "next/server";
import {
  getLatestRemediationSteps,
  listAlerts,
  listComplianceChecks,
  listRecoveryAlerts,
} from "@/backend/services/alerts";

/** GET /api/alerts — Returns active alerts, recovery events, CPCB/WHO compliance checks, and latest remediation plan. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const limitParam = Number(searchParams.get("limit") ?? "0");
  const waterBodyId = searchParams.get("waterBodyId") ?? undefined;

  const [alerts, recoveryAlerts, complianceChecks, remediationPlan] =
    await Promise.all([
      listAlerts({
        waterBodyId,
        limit: Number.isFinite(limitParam) && limitParam > 0 ? limitParam : undefined,
      }),
      listRecoveryAlerts({ waterBodyId, limit: 10 }),
      listComplianceChecks(),
      getLatestRemediationSteps(),
    ]);

  return NextResponse.json({
    alerts,
    recoveryAlerts,
    complianceChecks,
    remediationPlan,
  });
}

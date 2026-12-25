import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { listAuditEvents } from "@/backend/services/audit";

/** GET /api/admin/audit-log — Admin-only immutable audit event stream. */
export async function GET() {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const items = await listAuditEvents(100);
  return NextResponse.json({ items });
}

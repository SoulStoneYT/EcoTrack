import { NextResponse } from "next/server";
import { getBackendHealth } from "@/backend/services/health";

/** GET /api/health — Returns service liveness and current UTC timestamp. */
export async function GET() {
  return NextResponse.json(getBackendHealth());
}

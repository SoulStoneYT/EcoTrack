import { NextResponse } from "next/server";
import { getBackendHealth } from "@/backend/services/health";

export async function GET() {
  const health = await getBackendHealth();
  return NextResponse.json(health, {
    status: health.status === "ok" ? 200 : 503,
  });
}

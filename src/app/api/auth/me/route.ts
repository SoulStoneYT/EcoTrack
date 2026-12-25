import { NextResponse } from "next/server";
import { getAuthContext } from "@/backend/auth/session";

/** GET /api/auth/me — Returns the verified session user and DB-backed role. */
export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ authenticated: false, user: null, role: "Citizen" });
  }
  return NextResponse.json({
    authenticated: true,
    user: ctx.profile,
    role: ctx.role,
  });
}

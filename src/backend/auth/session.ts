import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/backend/supabase/server";

/**
 * Constant-time check for `Authorization: Bearer <CRON_SECRET>`.
 */
export function verifyCronSecret(authHeader: string | null): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !authHeader) return false;
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader.trim(), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export type UserRole = "Citizen" | "Technician" | "Admin";

export interface AuthProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  language: "English" | "हिन्दी" | "मराठी";
}

/**
 * Verifies the current Supabase user server-side (via getUser, never unverified getSession)
 * and loads their database-backed role from public.profiles.
 */
export async function getAuthContext(): Promise<{
  userId: string;
  email: string;
  role: UserRole;
  profile: AuthProfile;
} | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, language")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return {
      userId: user.id,
      email: user.email ?? "",
      role: "Citizen",
      profile: {
        id: user.id,
        email: user.email ?? "",
        full_name: "",
        role: "Citizen",
        language: "English",
      },
    };
  }

  return {
    userId: user.id,
    email: profile.email || user.email || "",
    role: profile.role as UserRole,
    profile: profile as AuthProfile,
  };
}

/**
 * Route-handler guard returning a 401/403 NextResponse when the caller lacks a required role.
 */
export async function requireRole(allowed: UserRole[]) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  if (!allowed.includes(ctx.role)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Insufficient permissions for this action" },
        { status: 403 }
      ),
    };
  }
  return { ok: true as const, auth: ctx };
}

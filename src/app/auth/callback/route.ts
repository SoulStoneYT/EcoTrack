import { NextResponse } from "next/server";
import { createClient } from "@/backend/supabase/server";
import { getSafeNextPath } from "@/frontend/utils/safeRedirect";

/**
 * GET /auth/callback
 * Exchanges Supabase PKCE auth codes (email confirmation & password recovery)
 * for session cookies, then redirects safely to a relative `next` path.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = getSafeNextPath(searchParams.get("next")) ?? "/account";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${nextPath}`);
    }
  }

  if (nextPath.startsWith("/reset-password")) {
    return NextResponse.redirect(`${origin}/forgot-password?error=expired`);
  }

  return NextResponse.redirect(`${origin}/account?error=invalid_link`);
}

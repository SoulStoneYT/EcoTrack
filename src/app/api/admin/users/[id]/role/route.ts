import { NextResponse } from "next/server";
import { requireRole, type UserRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

const ALLOWED_ROLES: UserRole[] = ["Citizen", "Technician", "Admin"];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireRole(["Admin"]);
  if (!guard.ok) return guard.response;

  const { id: targetId } = await context.params;
  let body: { role?: string; reason?: string };

  try {
    body = (await req.json()) as { role?: string; reason?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const nextRole = body.role as UserRole | undefined;
  if (!nextRole || !ALLOWED_ROLES.includes(nextRole)) {
    return NextResponse.json(
      { error: "Role must be Citizen, Technician, or Admin." },
      { status: 400 }
    );
  }

  if (targetId === guard.auth.userId && nextRole !== "Admin") {
    return NextResponse.json(
      {
        error:
          "You cannot remove your own Admin access while signed in.",
      },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", targetId)
    .single();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { data: updated, error: updateError } = await supabase
    .from("profiles")
    .update({ role: nextRole, updated_at: now })
    .eq("id", targetId)
    .select("id, email, full_name, role, language, created_at, updated_at")
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  const reason = body.reason?.trim();
  const eventText = reason
    ? `Role changed: ${existing.role} → ${nextRole} (${reason})`
    : `Role changed: ${existing.role} → ${nextRole}`;

  await supabase.from("audit_events").insert({
    event: eventText,
    target: existing.email || targetId,
    actor: guard.auth.email,
    actor_id: guard.auth.userId,
    severity: nextRole === "Admin" ? "warning" : "info",
  });

  return NextResponse.json({ ok: true, user: updated });
}

import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

/**
 * PATCH /api/alerts/[id]
 * Marks a system alert as read or unread. Admin-only because `public.alerts.unread`
 * is shared state protected by RLS (`alerts_admin_update`).
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const { id } = await params;
  try {
    const body = (await req.json()) as { unread?: boolean };
    const nextUnread = Boolean(body?.unread);

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("alerts")
      .update({ unread: nextUnread })
      .eq("id", id)
      .select("id, unread")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Alert not found." },
        { status: error ? 500 : 404 }
      );
    }

    return NextResponse.json({ ok: true, id: data.id, unread: data.unread });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

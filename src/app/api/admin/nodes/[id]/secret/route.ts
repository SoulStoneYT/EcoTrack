import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { createAdminClient } from "@/backend/supabase/admin";

/**
 * POST /api/admin/nodes/[id]/secret
 * Rotates a node's per-device HMAC-SHA256 secret in `private.device_secrets`.
 * Returns the new secret ONCE for flashing onto the ESP32.
 */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireRole(["Admin"]);
  if (!gate.ok) return gate.response;

  const { id } = await params;
  const supabase = createAdminClient();
  const { data: node } = await supabase
    .from("esp32_nodes")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (!node) {
    return NextResponse.json({ error: "Node not found." }, { status: 404 });
  }

  const hmacSecret = crypto.randomBytes(24).toString("hex");
  const { error } = await supabase
    .schema("private")
    .from("device_secrets")
    .upsert(
      {
        node_id: id,
        hmac_secret: hmacSecret,
        rotated_at: new Date().toISOString(),
      },
      { onConflict: "node_id" }
    );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from("audit_events").insert({
    event: `Rotated HMAC secret for ${id}`,
    target: id,
    actor: gate.auth.email || "Admin",
    actor_id: gate.auth.userId,
    severity: "warning",
  });

  return NextResponse.json({ ok: true, nodeId: id, hmacSecret });
}

import { createAdminClient } from "@/backend/supabase/admin";

/**
 * Dispatches follower notifications when an Admin approves a remediation plan.
 * Uses Resend HTTP API when `RESEND_API_KEY` is configured; otherwise logs the
 * notification count safely without failing the approval workflow.
 */
export async function notifyFollowersOnPlanApproval(params: {
  waterBodyId: string;
  waterBodyName: string;
  planId: string;
  summary: string;
}): Promise<{ notifiedCount: number; emailsSent: number }> {
  const supabase = createAdminClient();

  const { data: follows } = await supabase
    .from("followed_water_bodies")
    .select("user_id, email_alerts, in_site_alerts")
    .eq("water_body_id", params.waterBodyId);

  const recipients = follows ?? [];
  if (recipients.length === 0) {
    return { notifiedCount: 0, emailsSent: 0 };
  }

  const emailUserIds = recipients
    .filter((f) => f.email_alerts)
    .map((f) => f.user_id);

  let emailsSent = 0;
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (resendKey && emailUserIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email")
      .in("id", emailUserIds);

    const emails = (profiles ?? [])
      .map((p) => p.email?.trim())
      .filter((e): e is string => Boolean(e && e.includes("@")));

    if (emails.length > 0) {
      const fromAddress =
        process.env.RESEND_FROM_EMAIL?.trim() || "EcoTrack <onboarding@resend.dev>";

      for (const to of emails.slice(0, 25)) {
        try {
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: fromAddress,
              to: [to],
              subject: `EcoTrack Advisory: Remediation Plan Approved for ${params.waterBodyName}`,
              text: [
                `An authorized EcoTrack Administrator has approved a remediation action plan (${params.planId}) for ${params.waterBodyName}.`,
                "",
                params.summary,
                "",
                "View live readings and updates in your EcoTrack dashboard.",
              ].join("\n"),
            }),
          });
          if (res.ok) emailsSent += 1;
        } catch {
          // Non-fatal: continue notifying remaining subscribers
        }
      }
    }
  }

  await supabase.from("audit_events").insert({
    event: `Notified ${recipients.length} follower(s) (${emailsSent} email(s) sent)`,
    target: params.planId,
    actor: "Notification Dispatch",
    severity: "info",
  });

  return { notifiedCount: recipients.length, emailsSent };
}

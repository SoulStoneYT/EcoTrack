/**
 * Broadcasts validated 1-second ESP32 / simulator readings via Supabase Realtime
 * Broadcast HTTP API so Live (1s) charts animate smoothly on localhost and Vercel
 * without writing 86,400 rows/day into Postgres.
 */

export interface LiveTelemetryEvent {
  waterBodySlug: string;
  nodeId: string;
  recordedAt: string;
  tds: number;
  turbidity: number;
  temperature: number;
  wqi?: number;
  status?: string;
}

export async function broadcastLiveReading(
  event: LiveTelemetryEvent
): Promise<boolean> {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secretKey = (
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  )?.trim();

  if (!baseUrl || !secretKey) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    const res = await fetch(`${baseUrl}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: secretKey,
        Authorization: `Bearer ${secretKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        messages: [
          {
            topic: `live-telemetry:${event.waterBodySlug}`,
            event: "reading",
            payload: event,
          },
        ],
      }),
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

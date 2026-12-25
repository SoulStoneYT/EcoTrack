import { NextResponse } from "next/server";
import { processTelemetryBatch } from "@/backend/services/ingestion";

/**
 * POST /api/ingest
 * Accepts a single ESP32 JSON packet or a batch array (for buffered offline sync).
 * Requires `X-Signature` (HMAC-SHA256 hex digest of the raw request body).
 */
export async function POST(req: Request) {
  let rawBody = "";
  try {
    rawBody = await req.text();
    const parsed = JSON.parse(rawBody);
    const packets = Array.isArray(parsed) ? parsed : [parsed];
    if (packets.length === 0 || packets.length > 200) {
      return NextResponse.json(
        { error: "Batch must contain 1–200 packets." },
        { status: 400 }
      );
    }

    const signature = req.headers.get("x-signature");
    const result = await processTelemetryBatch(packets, rawBody, signature);
    return NextResponse.json(result, { status: result.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid request.";
    if (message.includes("SUPABASE_SECRET_KEY")) {
      return NextResponse.json(
        {
          error:
            "Server secret key not configured. Add SUPABASE_SECRET_KEY to .env.local.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
}

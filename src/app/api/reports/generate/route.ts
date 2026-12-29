import { NextResponse } from "next/server";
import { getAuthContext } from "@/backend/auth/session";
import {
  buildLakePdfReport,
  normalizeReportRange,
} from "@/backend/services/pdfReport";

/**
 * GET /api/reports/generate?slug=powai-lake&range=30d&ai=1
 * Generates and streams a standalone, branded PDF report for any monitored water body.
 * Anonymous callers receive the verified deterministic summary; Gemini AI summaries
 * (`ai=1`) require a signed-in session to protect API quota.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug")?.trim();
  if (!slug) {
    return NextResponse.json(
      { error: "Missing required query parameter: slug" },
      { status: 400 }
    );
  }

  const range = normalizeReportRange(searchParams.get("range"));
  const wantsAi = searchParams.get("ai") !== "0";
  const auth = wantsAi ? await getAuthContext() : null;
  const useAi = wantsAi && Boolean(auth);

  try {
    const result = await buildLakePdfReport(slug, range, { useAi });
    if (!result) {
      return NextResponse.json(
        { error: `Water body "${slug}" not found.` },
        { status: 404 }
      );
    }

    return new NextResponse(Buffer.from(result.buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "Cache-Control": "no-store",
        "X-Report-Provider": result.provider,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate PDF report.",
      },
      { status: 500 }
    );
  }
}

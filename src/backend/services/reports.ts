import { createClient } from "@/backend/supabase/server";
import type { ReportSummary } from "@/frontend/data/mock-ecotrack";
import { formatMonthYear } from "@/backend/utils/format";

export interface ReportDetail extends ReportSummary {
  contentMd: string;
  waterBodyId: string;
}

export async function listPublishedReports(): Promise<ReportSummary[]> {
  const supabase = await createClient();

  const [{ data: rows, error }, { data: wbs }] = await Promise.all([
    supabase
      .from("reports")
      .select(
        "id, slug, water_body_id, period_label, title, summary, verified_by_system, published_at"
      )
      .eq("review_status", "published")
      .order("published_at", { ascending: false }),
    supabase.from("water_bodies").select("id, name"),
  ]);

  if (error || !rows) return [];

  const wbMap = new Map<string, string>();
  for (const wb of wbs ?? []) {
    wbMap.set(wb.id, wb.name);
  }

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    periodLabel: row.period_label,
    title: row.title,
    summary: row.summary,
    waterBodyName: wbMap.get(row.water_body_id) ?? row.water_body_id,
    verifiedBySystem: row.verified_by_system,
    publishedAt: formatMonthYear(row.published_at),
  }));
}

export async function getReportBySlug(slug: string): Promise<ReportDetail | null> {
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("reports")
    .select(
      "id, slug, water_body_id, period_label, title, summary, content_md, verified_by_system, published_at"
    )
    .eq("slug", slug)
    .eq("review_status", "published")
    .single();

  if (error || !row) return null;

  const { data: wb } = await supabase
    .from("water_bodies")
    .select("name")
    .eq("id", row.water_body_id)
    .single();

  return {
    id: row.id,
    slug: row.slug,
    periodLabel: row.period_label,
    title: row.title,
    summary: row.summary,
    contentMd: row.content_md,
    waterBodyId: row.water_body_id,
    waterBodyName: wb?.name ?? row.water_body_id,
    verifiedBySystem: row.verified_by_system,
    publishedAt: formatMonthYear(row.published_at),
  };
}

"use client";

import * as React from "react";
import Link from "next/link";
import { Upload, X } from "lucide-react";
import { createClient } from "@/backend/supabase/client";
import {
  AppShell,
  Button,
  FilterChip,
  FormField,
  ImageLightbox,
  SkeletonBadge,
  SkeletonBlock,
  SkeletonButton,
  SkeletonRegion,
  StatusBadge,
} from "@/frontend/components";
import { useUserRole } from "@/frontend/context/RoleContext";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";
import { useI18n } from "@/i18n";

const CATEGORIES = [
  "Algae / Odor",
  "Foam / Discharge",
  "Dead fish",
  "Sensor damage",
] as const;

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function CommunityReportFormPage() {
  const { profile, loading: authLoading } = useUserRole();
  const { t, tEnum } = useI18n();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [waterBody, setWaterBody] = React.useState("Powai Lake");
  const [category, setCategory] = React.useState<string>(CATEGORIES[0]);
  const [description, setDescription] = React.useState("");
  const [photoFile, setPhotoFile] = React.useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>();
  const [submitted, setSubmitted] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/water-bodies")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: WaterBody[] }) => {
        if (active) setWaterBodies(data.items ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const handleSelectFile = (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setError(t("reportIssue.errType"));
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t("reportIssue.errSize"));
      return;
    }
    setError(undefined);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setError(t("reportIssue.errSignIn"));
      return;
    }
    if (!description.trim()) {
      setError(t("reportIssue.errDesc"));
      return;
    }

    setError(undefined);
    setSubmitting(true);

    try {
      let photoUrl: string | null = null;

      if (photoFile) {
        const supabase = createClient();
        const safeName = photoFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${profile.id}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("community-photos")
          .upload(path, photoFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: photoFile.type,
          });

        if (uploadError) {
          setError(t("reportIssue.errUpload", { msg: uploadError.message }));
          return;
        }

        const { data: pub } = supabase.storage
          .from("community-photos")
          .getPublicUrl(path);
        photoUrl = pub.publicUrl;
      }

      const matched = waterBodies.find(
        (wb) => wb.name.toLowerCase() === waterBody.trim().toLowerCase()
      );

      const res = await fetch("/api/community-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waterBodyId: matched?.id ?? null,
          locationLabel: waterBody.trim(),
          category,
          description: description.trim(),
          photoUrl,
        }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? t("reportIssue.errSubmit"));
        return;
      }

      setSubmitted(true);
      clearPhoto();
    } catch {
      setError(t("reportIssue.errNetwork"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            {t("reportIssue.title")}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {t("reportIssue.subtitle")}
          </p>
        </div>

        {authLoading ? (
          <SkeletonRegion
            label={t("reportIssue.loading")}
            className="space-y-5 rounded-lg border border-border-default bg-bg-surface p-6"
          >
            <div className="space-y-1.5">
              <SkeletonBlock className="h-3.5 w-36" />
              <SkeletonBlock className="h-[42px] w-full rounded-lg" />
            </div>
            <div className="space-y-2">
              <SkeletonBlock className="h-3.5 w-20" />
              <div className="flex flex-wrap gap-2">
                <SkeletonBadge width="w-24" height="h-8" />
                <SkeletonBadge width="w-28" height="h-8" />
                <SkeletonBadge width="w-20" height="h-8" />
                <SkeletonBadge width="w-28" height="h-8" />
              </div>
            </div>
            <SkeletonBlock className="h-28 w-full rounded-lg" />
            <SkeletonBlock className="h-24 w-full rounded-lg" />
            <SkeletonButton fullWidth />
          </SkeletonRegion>
        ) : !profile ? (
          <div className="grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
              <p className="text-sm leading-relaxed text-text-secondary">
                {t("reportIssue.signInPrompt").replace(/in Supabase Storage/gi, "with your report")}
              </p>
              <Link
                href="/account?next=/report-issue"
                className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
              >
                {t("reportIssue.signInToReport")}
              </Link>
            </div>
            <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-text-primary">
                What you can report
              </h2>
              <ul className="space-y-1.5 text-sm text-text-secondary">
                <li>• Unusual water color, algae bloom, or odor</li>
                <li>• Visible foam, oil sheen, or illegal dumping</li>
                <li>• Dead fish or sudden ecological changes</li>
                <li>• Damaged, tilted, or disconnected ESP32 sensors</li>
              </ul>
            </div>
          </div>
        ) : submitted ? (
          <div className="rounded-lg border border-status-good-fg bg-status-good-bg p-6 space-y-3">
            <StatusBadge status="good" label={t("reportIssue.submittedBadge")} />
            <h2 className="font-display text-xl font-semibold text-text-primary">
              {t("reportIssue.thankYouTitle", { waterBody })}
            </h2>
            <p className="text-sm text-text-secondary">
              {t("reportIssue.thankYouDesc", { category: tEnum("category", category) })}
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setSubmitted(false);
                setDescription("");
              }}
            >
              {t("reportIssue.submitAnother")}
            </Button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-lg border border-border-default bg-bg-surface p-6"
          >
            <FormField
              id="report-water-body"
              label={t("reportIssue.waterBodyLabel")}
              value={waterBody}
              onChange={(e) => setWaterBody(e.target.value)}
              list="known-water-bodies"
              required
            />
            <datalist id="known-water-bodies">
              {waterBodies.map((wb) => (
                <option key={wb.id} value={wb.name} />
              ))}
            </datalist>

            <div className="space-y-2">
              <span
                id="report-category-label"
                className="block text-sm font-medium text-text-primary"
              >
                {t("reportIssue.categoryLabel")}
              </span>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-labelledby="report-category-label"
              >
                {CATEGORIES.map((cat) => (
                  <FilterChip
                    key={cat}
                    active={category === cat}
                    onClick={() => setCategory(cat)}
                  >
                    {tEnum("category", cat)}
                  </FilterChip>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-text-primary">
                {t("reportIssue.photoLabel")}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => handleSelectFile(e.target.files?.[0])}
              />
              {photoPreview ? (
                <div className="relative overflow-hidden rounded-lg border border-border-default bg-bg-page p-2">
                  <ImageLightbox
                    src={photoPreview}
                    alt={t("reportIssue.previewAlt")}
                    title={photoFile?.name ?? t("reportIssue.previewTitle")}
                    caption={
                      photoFile
                        ? t("reportIssue.previewCaption", {
                            size: (photoFile.size / 1024).toFixed(0),
                          })
                        : undefined
                    }
                    allowOpenOriginal={false}
                    imgClassName="max-h-56 w-full rounded-md object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                    triggerClassName="rounded-md"
                  />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    aria-label={t("reportIssue.removePhoto")}
                    className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-bg-chrome/90 text-text-on-chrome shadow-sm hover:bg-bg-chrome cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                  <p className="mt-2 px-1 text-xs text-text-secondary">
                    {photoFile?.name} ({((photoFile?.size ?? 0) / 1024).toFixed(0)} KB)
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleSelectFile(e.dataTransfer.files?.[0]);
                  }}
                  className="flex h-28 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong bg-bg-page text-sm text-text-secondary hover:border-text-primary hover:text-text-primary transition-colors cursor-pointer"
                >
                  <Upload className="h-5 w-5" aria-hidden />
                  <span>{t("reportIssue.dropPrompt")}</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="report-description"
                className="block text-sm font-medium text-text-primary"
              >
                {t("reportIssue.descriptionLabel")}
              </label>
              <textarea
                id="report-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-invalid={Boolean(error)}
                placeholder={t("reportIssue.descriptionPlaceholder")}
                className={[
                  "w-full rounded-lg bg-bg-surface p-3 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none",
                  error
                    ? "border-2 border-[#EF4444]"
                    : "border border-border-default focus:border-2 focus:border-text-primary",
                ].join(" ")}
              />
              {error && (
                <p role="alert" className="text-xs text-status-critical-fg">
                  {error}
                </p>
              )}
            </div>

            <Button type="submit" variant="primary" fullWidth loading={submitting}>
              {submitting ? t("reportIssue.submittingBtn") : t("reportIssue.submitBtn")}
            </Button>
          </form>
        )}
      </div>
    </AppShell>
  );
}

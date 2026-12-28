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
      setError("Please attach a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image must be 5 MB or smaller.");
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
      setError("Please sign in before submitting an observation.");
      return;
    }
    if (!description.trim()) {
      setError("Please describe what you observed.");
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
          setError(`Photo upload failed: ${uploadError.message}`);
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
        setError(data.error ?? "Could not submit observation.");
        return;
      }

      setSubmitted(true);
      clearPhoto();
    } catch {
      setError("Network error while submitting report.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[720px] space-y-6 px-4 py-8 md:px-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Submit Community Observation
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            Report visible water changes or hardware issues for admin review.
          </p>
        </div>

        {authLoading ? (
          <SkeletonRegion
            label="Loading observation form"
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
          <div className="rounded-lg border border-border-default bg-bg-surface p-6 space-y-4">
            <p className="text-sm text-text-secondary">
              Sign in with your EcoTrack account to submit observations and attach
              photos stored securely in Supabase Storage.
            </p>
            <Link
              href="/account?next=/report-issue"
              className="inline-flex h-[42px] items-center justify-center rounded-lg bg-bg-brand px-5 text-sm font-medium text-text-on-brand hover:bg-bg-brand-strong transition-colors"
            >
              Sign in to report
            </Link>
          </div>
        ) : submitted ? (
          <div className="rounded-lg border border-status-good-fg bg-status-good-bg p-6 space-y-3">
            <StatusBadge status="good" label="Submitted for review" />
            <h2 className="font-display text-xl font-semibold text-text-primary">
              Thank you — observation logged for {waterBody}
            </h2>
            <p className="text-sm text-text-secondary">
              Category: {category}. Our review queue team will cross-check
              against the latest ESP32 and Sentinel-2 data.
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setSubmitted(false);
                setDescription("");
              }}
            >
              Submit another report
            </Button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-lg border border-border-default bg-bg-surface p-6"
          >
            <FormField
              id="report-water-body"
              label="Water body / Location"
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
                Category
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
                    {cat}
                  </FilterChip>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-text-primary">
                Photo (optional · JPEG, PNG, WebP · max 5 MB)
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
                    alt="Selected observation preview"
                    title={photoFile?.name ?? "Observation preview"}
                    caption={
                      photoFile
                        ? `${(photoFile.size / 1024).toFixed(0)} KB · Click outside or press Escape to close`
                        : undefined
                    }
                    allowOpenOriginal={false}
                    imgClassName="max-h-56 w-full rounded-md object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                    triggerClassName="rounded-md"
                  />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    aria-label="Remove selected photo"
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
                  <span>Click or drag photo to attach</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="report-description"
                className="block text-sm font-medium text-text-primary"
              >
                Description
              </label>
              <textarea
                id="report-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-invalid={Boolean(error)}
                placeholder="Describe color, odor, location along the shoreline..."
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
              {submitting ? "Uploading & submitting..." : "Submit observation"}
            </Button>
          </form>
        )}
      </div>
    </AppShell>
  );
}

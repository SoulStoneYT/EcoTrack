"use client";

import * as React from "react";
import { Upload } from "lucide-react";
import {
  AppShell,
  Button,
  FilterChip,
  FormField,
  StatusBadge,
} from "@/frontend/components";

const CATEGORIES = [
  "Algae / Odor",
  "Foam / Discharge",
  "Dead fish",
  "Sensor damage",
] as const;

export default function CommunityReportFormPage() {
  const [waterBody, setWaterBody] = React.useState("Powai Lake");
  const [category, setCategory] = React.useState<string>(CATEGORIES[0]);
  const [description, setDescription] = React.useState("");
  const [error, setError] = React.useState<string | undefined>();
  const [submitted, setSubmitted] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError("Please describe what you observed.");
      return;
    }
    setError(undefined);
    setSubmitted(true);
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

        {submitted ? (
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
            />

            <div className="space-y-2">
              <span className="block text-sm font-medium text-text-primary">
                Category
              </span>
              <div className="flex flex-wrap gap-2">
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
                Photo (optional)
              </span>
              <div className="flex h-28 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong bg-bg-page text-sm text-text-secondary">
                <Upload className="h-5 w-5" aria-hidden />
                <span>Tap or drag photo to attach</span>
              </div>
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

            <Button type="submit" variant="primary" fullWidth>
              Submit observation
            </Button>
          </form>
        )}
      </div>
    </AppShell>
  );
}

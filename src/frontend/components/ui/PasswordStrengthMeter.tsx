"use client";

import * as React from "react";
import { Check, Circle } from "lucide-react";
import {
  evaluatePassword,
  PASSWORD_RULE_LABELS,
  type PasswordEvaluation,
} from "@/frontend/utils/password";

export interface PasswordStrengthMeterProps {
  password: string;
  /** Optional pre-computed evaluation if parent already calls evaluatePassword. */
  evaluation?: PasswordEvaluation;
  className?: string;
}

const SCORE_BAR_CLASS: Record<PasswordEvaluation["score"], string> = {
  0: "bg-bg-subtle",
  1: "bg-status-critical-fg",
  2: "bg-status-warning-fg",
  3: "bg-status-info-fg",
  4: "bg-status-good-fg",
};

const SCORE_TEXT_CLASS: Record<PasswordEvaluation["score"], string> = {
  0: "text-text-secondary",
  1: "text-status-critical-fg",
  2: "text-status-warning-fg",
  3: "text-status-info-fg",
  4: "text-status-good-fg",
};

/**
 * 4-segment password strength meter and live rule checklist
 * styled with EcoTrack semantic status tokens.
 */
export function PasswordStrengthMeter({
  password,
  evaluation,
  className = "",
}: PasswordStrengthMeterProps) {
  const result = evaluation ?? evaluatePassword(password);
  const activeBarClass = SCORE_BAR_CLASS[result.score];
  const labelTextClass = SCORE_TEXT_CLASS[result.score];

  return (
    <div
      className={`rounded-lg border border-border-default bg-bg-page p-3 space-y-2.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-text-secondary">
          Password strength
        </span>
        <span
          aria-live="polite"
          className={`font-medium ${labelTextClass}`}
        >
          {result.score === 0 ? "Not entered" : result.label}
        </span>
      </div>

      {/* 4-segment strength bar */}
      <div className="grid grid-cols-4 gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((segment) => {
          const filled = result.score >= segment;
          return (
            <span
              key={segment}
              className={`h-1.5 rounded-full transition-colors ${
                filled ? activeBarClass : "bg-bg-subtle"
              }`}
            />
          );
        })}
      </div>

      {/* Rule checklist */}
      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" aria-label="Password requirements">
        {PASSWORD_RULE_LABELS.map(({ key, label }) => {
          const met = result.rules[key];
          return (
            <li
              key={key}
              className={`flex items-center gap-1.5 text-xs ${
                met ? "text-status-good-fg font-medium" : "text-text-secondary"
              }`}
            >
              {met ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
              ) : (
                <Circle className="h-3 w-3 shrink-0 opacity-60" aria-hidden />
              )}
              <span>{label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

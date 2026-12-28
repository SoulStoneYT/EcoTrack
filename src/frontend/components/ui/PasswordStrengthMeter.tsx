"use client";

import * as React from "react";
import { Check, Circle } from "lucide-react";
import {
  evaluatePassword,
  PASSWORD_RULE_LABELS,
  type PasswordEvaluation,
} from "@/frontend/utils/password";
import { useI18n, type TranslationKey } from "@/i18n";

const RULE_KEY_MAP: Record<keyof PasswordEvaluation["rules"], TranslationKey> = {
  length: "account.ruleLength",
  upper: "account.ruleUpper",
  lower: "account.ruleLower",
  number: "account.ruleNumber",
  special: "account.ruleSpecial",
};

const LABEL_KEY_MAP: Record<PasswordEvaluation["score"], TranslationKey> = {
  0: "account.strengthNotEntered",
  1: "account.strengthWeak",
  2: "account.strengthFair",
  3: "account.strengthGood",
  4: "account.strengthStrong",
};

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
  const { t } = useI18n();
  const result = evaluation ?? evaluatePassword(password);
  const activeBarClass = SCORE_BAR_CLASS[result.score];
  const labelTextClass = SCORE_TEXT_CLASS[result.score];

  return (
    <div
      className={`rounded-lg border border-border-default bg-bg-page p-3 space-y-2.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-text-secondary">
          {t("account.strengthTitle")}
        </span>
        <span
          aria-live="polite"
          className={`font-medium ${labelTextClass}`}
        >
          {t(LABEL_KEY_MAP[result.score])}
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
      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" aria-label={t("account.requirementsAria")}>
        {PASSWORD_RULE_LABELS.map(({ key }) => {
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
              <span>{t(RULE_KEY_MAP[key])}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

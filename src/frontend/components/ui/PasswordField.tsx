"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { useI18n } from "@/i18n";

export interface PasswordFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  id: string;
  label: string;
  /** Optional element rendered on the right of the label row (e.g., "Forgot password?" link). */
  labelTrailing?: React.ReactNode;
  helperText?: string;
  error?: string;
}

/**
 * Accessible password input matching EcoTrack FormField tokens with:
 * - Show / hide password toggle
 * - Caps Lock active warning
 * - Optional trailing slot in the label row
 * - Full password manager / autoComplete compatibility (never blocks paste)
 */
export const PasswordField = React.forwardRef<HTMLInputElement, PasswordFieldProps>(
  (
    {
      id,
      label,
      labelTrailing,
      helperText,
      error,
      className = "",
      onKeyDown,
      onKeyUp,
      onBlur,
      ...props
    },
    ref
  ) => {
    const { t } = useI18n();
    const [visible, setVisible] = React.useState(false);
    const [capsLockOn, setCapsLockOn] = React.useState(false);

    const handleKeyState = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (typeof e.getModifierState === "function") {
        setCapsLockOn(e.getModifierState("CapsLock"));
      }
    };

    const describedByIds: string[] = [];
    if (error) describedByIds.push(`${id}-error`);
    else if (helperText) describedByIds.push(`${id}-helper`);
    if (capsLockOn) describedByIds.push(`${id}-capslock`);

    return (
      <div className={`w-full ${className}`}>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor={id}
            className="block text-sm font-medium text-text-primary"
          >
            {label}
          </label>
          {labelTrailing}
        </div>

        <div className="relative flex items-center">
          <input
            ref={ref}
            id={id}
            type={visible ? "text" : "password"}
            aria-invalid={Boolean(error)}
            aria-describedby={describedByIds.length > 0 ? describedByIds.join(" ") : undefined}
            onKeyDown={(e) => {
              handleKeyState(e);
              onKeyDown?.(e);
            }}
            onKeyUp={(e) => {
              handleKeyState(e);
              onKeyUp?.(e);
            }}
            onBlur={(e) => {
              setCapsLockOn(false);
              onBlur?.(e);
            }}
            className={[
              "h-[42px] w-full rounded-lg bg-bg-surface pl-3.5 pr-11 text-sm text-text-primary placeholder:text-text-secondary",
              "disabled:bg-bg-subtle disabled:text-text-secondary disabled:cursor-not-allowed",
              "focus:outline-none",
              error
                ? "border-2 border-[#EF4444] shadow-[0_0_0_3px_rgba(239,68,68,0.12)]"
                : "border border-border-default hover:border-text-primary focus:border-2 focus:border-text-primary focus:shadow-[0_0_0_3px_var(--focus-ring)]",
            ].join(" ")}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? t("account.hidePassword") : t("account.showPassword")}
            aria-pressed={visible}
            disabled={props.disabled}
            className="absolute right-0 inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary hover:bg-bg-subtle hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-primary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer md:right-1.5 md:h-8 md:w-8"
          >
            {visible ? (
              <EyeOff className="h-4 w-4" aria-hidden />
            ) : (
              <Eye className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>

        {capsLockOn && (
          <p
            id={`${id}-capslock`}
            role="status"
            className="mt-1 text-xs font-medium text-status-warning-fg"
          >
            {t("account.capsLockOn")}
          </p>
        )}

        {error ? (
          <p
            id={`${id}-error`}
            role="alert"
            className="mt-1 text-xs text-status-critical-fg"
          >
            {error}
          </p>
        ) : helperText ? (
          <p id={`${id}-helper`} className="mt-1 text-xs text-text-secondary">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

PasswordField.displayName = "PasswordField";

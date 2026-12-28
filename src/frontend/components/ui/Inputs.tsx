"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { useI18n } from "@/i18n";

export interface SearchFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  error?: string;
  onClear?: () => void;
}

export const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(
  ({ error, onClear, value, id, name, className = "", ...props }, ref) => {
    const { t } = useI18n();
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const inputName = name ?? inputId;
    const errorId = `${inputId}-error`;
    const hasValue = typeof value === "string" && value.length > 0;
    return (
      <div className={`w-full ${className}`}>
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-text-secondary"
            aria-hidden
          />
          <input
            ref={ref}
            id={inputId}
            name={inputName}
            type="search"
            value={value}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className={[
              "h-[44px] w-full rounded-lg bg-bg-surface pl-10 pr-11 text-sm text-text-primary placeholder:text-text-secondary transition-shadow md:h-[42px] md:pr-9",
              "focus:outline-none",
              error
                ? "border-2 border-[#EF4444] shadow-[0_0_0_3px_rgba(239,68,68,0.12)]"
                : "border border-border-default hover:border-text-primary focus:border-2 focus:border-text-primary focus:shadow-[0_0_0_3px_var(--focus-ring)]",
            ].join(" ")}
            {...props}
          />
          {hasValue && onClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label={t("common.clearSearch")}
              className="absolute right-0.5 inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer md:right-1 md:h-8 md:w-8 md:rounded"
            >
              <X className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden />
            </button>
          )}
        </div>
        {error && (
          <p id={errorId} role="alert" className="mt-1 text-xs text-status-critical-fg">
            {error}
          </p>
        )}
      </div>
    );
  }
);

SearchField.displayName = "SearchField";

export interface FormFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  helperText?: string;
  error?: string;
}

export const FormField = React.forwardRef<HTMLInputElement, FormFieldProps>(
  ({ id, label, helperText, error, className = "", ...props }, ref) => {
    const describedBy = error
      ? `${id}-error`
      : helperText
        ? `${id}-helper`
        : undefined;

    return (
      <div className={`w-full ${className}`}>
        <label
          htmlFor={id}
          className="mb-1.5 block text-sm font-medium text-text-primary"
        >
          {label}
        </label>
        <input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={[
            "h-[42px] w-full rounded-lg bg-bg-surface px-3.5 text-sm text-text-primary placeholder:text-text-secondary",
            "disabled:bg-bg-subtle disabled:text-text-secondary disabled:cursor-not-allowed",
            "focus:outline-none",
            error
              ? "border-2 border-[#EF4444] shadow-[0_0_0_3px_rgba(239,68,68,0.12)]"
              : "border border-border-default hover:border-text-primary focus:border-2 focus:border-text-primary focus:shadow-[0_0_0_3px_var(--focus-ring)]",
          ].join(" ")}
          {...props}
        />
        {error ? (
          <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-status-critical-fg">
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

FormField.displayName = "FormField";

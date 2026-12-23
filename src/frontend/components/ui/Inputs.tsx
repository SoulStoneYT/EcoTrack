import * as React from "react";
import { Search, X } from "lucide-react";

export interface SearchFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  error?: string;
  onClear?: () => void;
}

export const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(
  ({ error, onClear, value, className = "", ...props }, ref) => {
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
            type="search"
            value={value}
            aria-invalid={Boolean(error)}
            className={[
              "h-[42px] w-full rounded-lg bg-bg-surface pl-10 pr-9 text-sm text-text-primary placeholder:text-text-secondary transition-shadow",
              "focus:outline-none",
              error
                ? "border-2 border-[#EF4444] shadow-[0_0_0_3px_rgba(239,68,68,0.12)]"
                : "border border-border-default hover:border-text-primary focus:border-2 focus:border-text-primary focus:shadow-[0_0_0_3px_rgba(15,23,42,0.10)]",
            ].join(" ")}
            {...props}
          />
          {hasValue && onClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search"
              className="absolute right-2.5 rounded p-1 text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-1 text-xs text-status-critical-fg">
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
              : "border border-border-default hover:border-text-primary focus:border-2 focus:border-text-primary focus:shadow-[0_0_0_3px_rgba(15,23,42,0.10)]",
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

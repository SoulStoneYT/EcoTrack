"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { Check, Minus } from "lucide-react";

export interface CheckboxProps
  extends React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> {
  label: string;
}

export function Checkbox({ label, id, className = "", ...props }: CheckboxProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  return (
    <div className={`inline-flex min-h-[44px] items-center gap-1 ${className}`}>
      <CheckboxPrimitive.Root
        id={inputId}
        className="group -ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        {...props}
      >
        <span
          className={[
            "flex h-[18px] w-[18px] items-center justify-center rounded border-[1.5px] border-border-strong bg-bg-surface transition-colors",
            "group-data-[state=checked]:border-transparent group-data-[state=checked]:bg-bg-brand group-data-[state=checked]:text-text-on-brand",
            "group-data-[state=indeterminate]:border-transparent group-data-[state=indeterminate]:bg-bg-brand group-data-[state=indeterminate]:text-text-on-brand",
          ].join(" ")}
        >
          <CheckboxPrimitive.Indicator className="flex items-center justify-center">
            {props.checked === "indeterminate" ? (
              <Minus className="h-3 w-3 stroke-[3]" aria-hidden />
            ) : (
              <Check className="h-3 w-3 stroke-[3]" aria-hidden />
            )}
          </CheckboxPrimitive.Indicator>
        </span>
      </CheckboxPrimitive.Root>
      <label
        htmlFor={inputId}
        className="text-sm text-text-primary select-none cursor-pointer peer-disabled:opacity-40"
      >
        {label}
      </label>
    </div>
  );
}

export const RadioGroup = RadioGroupPrimitive.Root;

export interface RadioItemProps
  extends React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> {
  label: string;
}

export function RadioItem({ label, id, className = "", ...props }: RadioItemProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  return (
    <div className={`inline-flex min-h-[44px] items-center gap-1 ${className}`}>
      <RadioGroupPrimitive.Item
        id={inputId}
        className="group -ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        {...props}
      >
        <span
          className={[
            "flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.5px] border-border-strong bg-bg-surface transition-colors",
            "group-data-[state=checked]:border-2 group-data-[state=checked]:border-text-primary",
          ].join(" ")}
        >
          <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
            <span className="h-2 w-2 rounded-full bg-text-primary" />
          </RadioGroupPrimitive.Indicator>
        </span>
      </RadioGroupPrimitive.Item>
      <label
        htmlFor={inputId}
        className="text-sm text-text-primary select-none cursor-pointer"
      >
        {label}
      </label>
    </div>
  );
}

export interface ToggleProps
  extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  label?: string;
}

export function Toggle({ label, id, className = "", ...props }: ToggleProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <SwitchPrimitive.Root
        id={inputId}
        className={[
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-border-strong transition-colors",
          "data-[state=checked]:bg-brand-accent",
          "disabled:opacity-40 disabled:cursor-not-allowed",
        ].join(" ")}
        {...props}
      >
        <SwitchPrimitive.Thumb className="pointer-events-none block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[22px]" />
      </SwitchPrimitive.Root>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-text-primary select-none cursor-pointer"
        >
          {label}
        </label>
      )}
    </div>
  );
}

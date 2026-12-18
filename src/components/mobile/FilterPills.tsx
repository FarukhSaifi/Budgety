"use client";

import { SegmentedTabs } from "@ui";

import { cn } from "@utils/cn";

export interface FilterPillOption<T extends string = string> {
  value: T;
  label: string;
  /** Semantic selected tint — forwarded to `SegmentedTabs`. */
  tone?: "brand" | "expense" | "income";
}

export interface FilterPillsProps<T extends string = string> {
  options: FilterPillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
  /** Underline style used on Analytics income category filters. */
  variant?: "pill" | "underline";
}

/**
 * Filter control. Default `pill` delegates to shared `SegmentedTabs`;
 * `underline` keeps the Analytics category strip.
 */
export function FilterPills<T extends string = string>({
  options,
  value,
  onChange,
  className,
  ariaLabel,
  variant = "pill",
}: FilterPillsProps<T>) {
  if (variant === "underline") {
    return (
      <div
        className={cn("flex w-full min-w-0 gap-2 overflow-x-auto pb-1 scrollbar-none", className)}
        role="tablist"
        aria-label={ariaLabel}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center px-2 pb-2 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--focus-ring)",
                active
                  ? "border-b-2 border-primary-main font-semibold text-primary-main"
                  : "border-b-2 border-transparent text-on-surface-variant",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <SegmentedTabs
      ariaLabel={ariaLabel}
      options={options}
      value={value}
      onChange={onChange}
      className={className}
    />
  );
}
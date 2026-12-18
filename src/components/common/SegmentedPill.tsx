"use client";

import { SEGMENTED_TAB_TONES } from "@constants";

import { cn } from "@utils/cn";

export interface SegmentedPillOption<T extends string = string> {
  value: T;
  label: string;
  /** Semantic thumb tint when this option is active. */
  tone?: "brand" | "expense" | "income";
}

export interface SegmentedPillProps<T extends string = string> {
  options: SegmentedPillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Compact pill segmented control (radiogroup). Track is rounded-full;
 * the active option renders as an elevated thumb.
 */
export function SegmentedPill<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: SegmentedPillProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "flex w-full min-w-0 gap-1 overflow-x-auto rounded-full bg-surface-container p-1 ring-1 ring-outline-variant/70 scrollbar-none",
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const tone = opt.tone ?? "brand";
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-10 min-w-0 flex-1 basis-0 truncate rounded-full px-1.5 py-2 text-center text-xs font-semibold transition-all duration-160 ease-out sm:px-2 sm:text-sm",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--focus-ring) focus-visible:ring-offset-1",
              active ? SEGMENTED_TAB_TONES[tone] : SEGMENTED_TAB_TONES.inactive,
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

"use client";

import Box from "@mui/material/Box";

import { SEGMENTED_TAB_TONES } from "@constants";

import { cn } from "@utils/cn";

import { Text } from "./Text";

export type SegmentedTabTone = "brand" | "income" | "expense";

export interface SegmentedTabOption<T extends string = string> {
  value: T;
  label: string;
  /** Active tab tint; defaults to brand (primary card thumb). */
  tone?: SegmentedTabTone;
}

export type SegmentedTabsVariant = "default" | "compact";

export interface SegmentedTabsProps<T extends string = string> {
  options: SegmentedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
  /** `compact` — shorter mobile row (h-9 thumbs, tighter padding). Desktop still uses equal-width tabs. */
  variant?: SegmentedTabsVariant;
}

export function SegmentedTabs<T extends string = string>({
  options,
  value,
  onChange,
  className,
  ariaLabel,
  variant = "default",
}: SegmentedTabsProps<T>) {
  const compact = variant === "compact";

  return (
    <Box
      className={cn(
        "relative w-full min-w-0",
        compact &&
          "max-md:after:pointer-events-none max-md:after:absolute max-md:after:inset-y-0 max-md:after:right-0 max-md:after:z-[1] max-md:after:w-8 max-md:after:rounded-r-full max-md:after:bg-gradient-to-l max-md:after:from-surface max-md:after:to-transparent",
        className,
      )}
    >
      <Box
        className={cn(
          "flex w-full min-w-0 snap-x snap-proximity overflow-x-auto rounded-full border border-outline-variant/35 bg-surface-low/80 backdrop-blur-sm scrollbar-none",
          compact ? "scroll-px-2 gap-0.5 p-0.5" : "scroll-px-1 gap-1 p-1",
          "md:snap-none md:overflow-x-visible",
        )}
        role="tablist"
        aria-label={ariaLabel}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          const tone: SegmentedTabTone = opt.tone ?? "brand";
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                "inline-flex shrink-0 snap-start items-center justify-center whitespace-nowrap rounded-full transition-[background-color,box-shadow,color] duration-fast ease-standard",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-main/35 focus-visible:ring-offset-1",
                "md:min-h-9 md:min-w-0 md:flex-1 md:basis-0 md:snap-none",
                compact
                  ? "min-h-9 px-2.5 py-1.5 max-md:last:mr-1 sm:px-3"
                  : "min-h-11 snap-start px-3 py-2 sm:px-4",
                active ? SEGMENTED_TAB_TONES[tone] : SEGMENTED_TAB_TONES.inactive,
              )}
            >
              <Text
                variant="caption"
                component="span"
                className={cn(
                  "!font-semibold !text-inherit",
                  compact && "!text-[11px] !leading-tight sm:!text-xs",
                )}
              >
                {opt.label}
              </Text>
            </button>
          );
        })}
      </Box>
    </Box>
  );
}
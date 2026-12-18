"use client";

import { FONT_NUMERIC } from "@constants";

import { ChevronLeftIcon, ChevronRightIcon } from "@components/icons";

import { cn } from "@utils/cn";

export interface PeriodShiftPillProps {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  prevLabel: string;
  nextLabel: string;
  /** When false, chevrons are omitted (e.g. all-time) but the label stays. */
  canShift?: boolean;
  size?: "xs" | "sm" | "md";
  className?: string;
}

/**
 * Compact period shift control: prev / label / next in a rounded-full track
 * matching SegmentedPill language.
 */
export function PeriodShiftPill({
  label,
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
  canShift = true,
  size = "md",
  className,
}: PeriodShiftPillProps) {
  const isXs = size === "xs";
  const isSm = size === "sm" || isXs;
  const chevronBtnClass = isXs ? "h-8 w-8" : isSm ? "h-9 w-9" : "h-11 w-11";
  const chevronIconClass = isXs ? "h-3.5 w-3.5" : isSm ? "h-4 w-4" : "h-5 w-5";
  const sideSpacerClass = isXs ? "w-8" : isSm ? "w-9" : "w-11";

  return (
    <div
      className={cn(
        "inline-flex max-w-full min-w-0 items-center rounded-full bg-surface-low/90 ring-1 ring-outline-variant/35",
        isXs ? "gap-0 p-0.5" : isSm ? "gap-0.5 p-0.5" : "gap-0.5 p-1",
        className,
      )}
    >
      {canShift ? (
        <button
          type="button"
          onClick={onPrev}
          aria-label={prevLabel}
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors",
            "hover:bg-primary-soft hover:text-primary-main",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--focus-ring) focus-visible:ring-offset-1",
            chevronBtnClass,
          )}
        >
          <ChevronLeftIcon className={chevronIconClass} />
        </button>
      ) : (
        <span className={cn("shrink-0", sideSpacerClass)} aria-hidden />
      )}

      <span
        className={cn(
          FONT_NUMERIC.CLASS,
          "min-w-0 flex-1 truncate text-center font-semibold text-brand-deep",
          isXs ? "px-0.5 text-[11px] leading-tight sm:text-xs" : isSm ? "px-1 text-xs" : "min-w-28 px-2 text-sm",
        )}
      >
        {label}
      </span>

      {canShift ? (
        <button
          type="button"
          onClick={onNext}
          aria-label={nextLabel}
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors",
            "hover:bg-primary-soft hover:text-primary-main",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--focus-ring) focus-visible:ring-offset-1",
            chevronBtnClass,
          )}
        >
          <ChevronRightIcon className={chevronIconClass} />
        </button>
      ) : (
        <span className={cn("shrink-0", sideSpacerClass)} aria-hidden />
      )}
    </div>
  );
}

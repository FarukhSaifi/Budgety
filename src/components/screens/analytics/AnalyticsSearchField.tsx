"use client";

import type { ChangeEvent } from "react";

import { UI_TEXT } from "@constants";

import { IconButton } from "@ui/icons";

import { CloseIcon, SearchIcon } from "@components/icons";

import { cn } from "@utils/cn";

export interface AnalyticsSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** Pill on desktop toolbar; bar on mobile page header. */
  layout?: "pill" | "bar";
}

export function AnalyticsSearchField({
  value,
  onChange,
  className,
  layout = "pill",
}: AnalyticsSearchFieldProps) {
  const isBar = layout === "bar";

  return (
    <label
      className={cn(
        "input-pill-focus flex min-w-0 items-center gap-2 border border-outline-variant transition-[box-shadow,border-color]",
        "focus-within:border-primary-main/40 focus-within:ring-2 focus-within:ring-primary-main/30",
        isBar
          ? "min-h-11 w-full rounded-2xl border-outline-variant/60 bg-card px-3.5 py-2 shadow-sm"
          : "flex-1 rounded-full bg-surface-low px-3 py-2 md:max-w-xs md:flex-none",
        className,
      )}
    >
      <SearchIcon className="h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        placeholder={UI_TEXT.SEARCH_ANALYTICS}
        aria-label={UI_TEXT.SEARCH_ANALYTICS}
        className="w-full min-w-0 appearance-none bg-transparent text-sm text-brand-deep outline-none ring-0 placeholder:text-on-surface-variant focus:outline-none focus:ring-0 focus-visible:outline-none"
      />
      {value.trim() ? (
        <IconButton
          type="button"
          touchTarget={false}
          aria-label={UI_TEXT.CLEAR_SEARCH}
          className="h-8 w-8 shrink-0 text-on-surface-variant hover:bg-surface-low"
          onClick={() => onChange("")}
        >
          <CloseIcon className="h-4 w-4" />
        </IconButton>
      ) : null}
    </label>
  );
}
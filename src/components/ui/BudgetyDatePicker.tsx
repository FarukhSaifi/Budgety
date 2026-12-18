"use client";

import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs, { type Dayjs } from "dayjs";

import {
  DATE_FORMAT,
  DATE_FORMAT_MONTH_YEAR,
  DATE_FORMAT_STORAGE,
  DATE_FORMAT_YEAR,
  DESIGN_SYSTEM_UI,
  RESPONSIVE,
} from "@constants";

import { cn } from "@utils/cn";

export type BudgetyDatePickerViews = "day" | "month" | "year";

export interface BudgetyDatePickerProps {
  value: string | null;
  onChange: (isoDate: string | null) => void;
  label?: string;
  /** Limit calendar views — month/year for period, day for ranges. */
  views?: BudgetyDatePickerViews[];
  openTo?: BudgetyDatePickerViews;
  format?: string;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  className?: string;
  slotProps?: {
    textField?: { size?: "small" | "medium"; fullWidth?: boolean };
  };
}

function toDayjs(value: string | null | undefined): Dayjs | null {
  if (!value) return null;
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed : null;
}

function toIsoDate(value: Dayjs | null): string | null {
  if (!value || !value.isValid()) return null;
  return value.format(DATE_FORMAT_STORAGE);
}

/**
 * Modest, token-themed MUI DatePicker wrapper for period / range controls.
 * Uses MobileDatePicker below `md` via `desktopModeMediaQuery` (touch-friendly dialog).
 */
export function BudgetyDatePicker({
  value,
  onChange,
  label,
  views = ["year", "month", "day"],
  openTo,
  format,
  minDate,
  maxDate,
  disabled,
  className,
  slotProps,
}: BudgetyDatePickerProps) {
  const resolvedFormat =
    format ??
    (views.includes("day")
      ? DATE_FORMAT
      : views.includes("month")
        ? DATE_FORMAT_MONTH_YEAR
        : DATE_FORMAT_YEAR);

  return (
    <div className={cn("budgety-date-picker min-w-0", className)}>
      <DatePicker
        label={label}
        value={toDayjs(value)}
        onChange={(next) => onChange(toIsoDate(next))}
        views={views}
        openTo={openTo ?? (views.includes("month") && !views.includes("day") ? "month" : "day")}
        format={resolvedFormat}
        minDate={toDayjs(minDate) ?? undefined}
        maxDate={toDayjs(maxDate) ?? undefined}
        disabled={disabled}
        desktopModeMediaQuery={RESPONSIVE.DATE_PICKER_DESKTOP_MEDIA_QUERY}
        slotProps={{
          textField: {
            size: slotProps?.textField?.size ?? "medium",
            fullWidth: slotProps?.textField?.fullWidth ?? true,
            slotProps: {
              htmlInput: {
                "aria-label": label || DESIGN_SYSTEM_UI.PERIOD_MONTH,
                style: {
                  fontSize: RESPONSIVE.INPUT_FONT_SIZE_MOBILE_PX,
                  minHeight: RESPONSIVE.TOUCH_TARGET_MIN_PX,
                },
              },
            },
          },
          desktopPaper: {
            sx: {
              borderRadius: "var(--radius-md)",
              boxShadow: "var(--shadow-elevated)",
              border: "1px solid var(--color-outline-variant)",
              backgroundColor: "var(--color-card)",
            },
          },
          mobilePaper: {
            sx: {
              borderRadius: "var(--radius-md)",
              boxShadow: "var(--shadow-elevated)",
              border: "1px solid var(--color-outline-variant)",
              backgroundColor: "var(--color-card)",
            },
          },
        }}
      />
    </div>
  );
}

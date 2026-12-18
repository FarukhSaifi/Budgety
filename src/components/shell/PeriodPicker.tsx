"use client";

import { useEffect, useRef, useState } from "react";

import dynamic from "next/dynamic";

import {
  DATE_FORMAT_MONTH_YEAR,
  DESIGN_SYSTEM_UI,
  FONT_NUMERIC,
  MONTHS,
  UI_TEXT,
  VIEW_PERIOD_LABELS,
  VIEW_PERIODS,
} from "@constants";

import { Select } from "@common";

import { ExpandMoreIcon } from "@components/icons";

import { useAppDispatch, useAppSelector } from "@store/hooks";
import { setViewPeriod } from "@store/slices/uiSlice";
import { cn } from "@utils/cn";
import { toStorageDate, todayStorage } from "@utils/dateUtils";
import { isViewingCurrentCalendarMonth } from "@utils/viewPeriodUtils";

import type { ViewPeriod } from "@/types";

const BudgetyDatePicker = dynamic(
  () =>
    import("@components/ui/BudgetyDatePicker").then((m) => ({
      default: m.BudgetyDatePicker,
    })),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-10 items-center rounded-md border border-outline-variant/60 bg-surface-low px-3 text-xs text-on-surface-variant"
        role="status"
        aria-live="polite"
      >
        {DESIGN_SYSTEM_UI.DATE_PICKER_LOADING}
      </div>
    ),
  },
);

function yearRange(): number[] {
  const current = new Date().getFullYear();
  const years: number[] = [];
  for (let y = current - 5; y <= current + 1; y += 1) years.push(y);
  return years;
}

function monthAnchorIso(month: number, year: number): string {
  const m = String(Math.min(12, Math.max(1, month))).padStart(2, "0");
  return `${year}-${m}-01`;
}

export type PeriodPickerProps = {
  /** `chip` matches Analytics / section header pill triggers. */
  variant?: "default" | "chip";
  /** Popover alignment relative to the trigger. */
  align?: "left" | "right";
  /** Abbreviated month label (e.g. "Jul 2026"). Defaults true for `chip`. */
  compact?: boolean;
  /** Show Custom Range option + date inputs. */
  allowRange?: boolean;
  className?: string;
};

export function PeriodPicker({
  variant = "default",
  align = "left",
  compact,
  allowRange = false,
  className,
}: PeriodPickerProps) {
  const dispatch = useAppDispatch();
  const { viewPeriod, selectedMonth, selectedYear, rangeStart, rangeEnd } = useAppSelector((state) => state.ui);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const useCompact = compact ?? variant === "chip";

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target) return;
      if (ref.current?.contains(target)) return;
      // Ignore clicks inside portaled MUI DatePicker popovers/dialogs so picking a date does not collapse early.
      if (target.closest?.(".MuiPopper-root, .MuiModal-root, .MuiDialog-root, .MuiPickersPopper-root")) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(".MuiPickersPopper-root, .MuiDialog-root")) return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const showJumpToThisMonth = !isViewingCurrentCalendarMonth(
    viewPeriod,
    selectedMonth,
    selectedYear,
    rangeStart,
    rangeEnd,
  );

  const jumpToThisMonth = () => {
    const now = new Date();
    dispatch(
      setViewPeriod({
        viewPeriod: VIEW_PERIODS.MONTHLY as ViewPeriod,
        selectedMonth: now.getMonth() + 1,
        selectedYear: now.getFullYear(),
      }),
    );
    setOpen(false);
    triggerRef.current?.focus();
  };

  const monthName = MONTHS[selectedMonth - 1] ?? "";
  const label =
    viewPeriod === VIEW_PERIODS.MONTHLY
      ? `${useCompact ? monthName.slice(0, 3) : monthName} ${selectedYear}`
      : viewPeriod === VIEW_PERIODS.YEARLY
        ? `${selectedYear}`
        : viewPeriod === VIEW_PERIODS.RANGE
          ? `${toStorageDate(rangeStart) || "…"} → ${toStorageDate(rangeEnd) || "…"}`
          : UI_TEXT.ALL_TIME;

  return (
    <div className={cn("relative", className)} ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={UI_TEXT.SELECT_PERIOD}
        className={cn(
          FONT_NUMERIC.CLASS,
          "inline-flex max-w-full items-center font-semibold transition-colors duration-fast ease-standard hover:bg-surface-high/80",
          variant === "chip" ? "min-h-9 md:min-h-11" : "min-h-11",
          variant === "chip"
            ? cn(
                "gap-0.5 rounded-full border border-outline-variant/60 bg-surface-low/90 px-2.5 text-xs text-brand-deep ring-1 ring-outline-variant/35",
                "h-9 min-h-9 max-md:py-0 md:gap-1 md:px-3 md:py-1.5",
              )
            : "gap-1.5 rounded-lg border border-outline-variant/60 bg-card px-3 py-2 text-sm sm:py-1.5",
        )}
      >
        <span className="truncate">{label}</span>
        <ExpandMoreIcon
          className={cn(
            "shrink-0 text-on-surface-variant transition-transform duration-fast ease-standard",
            variant === "chip" ? "h-3.5 w-3.5" : "h-4 w-4",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={UI_TEXT.SELECT_PERIOD}
          className={cn(
            "motion-popover-in absolute z-1000 mt-2 max-h-[min(80vh,28rem)] w-[min(100vw-2rem,20rem)] overflow-y-auto rounded-lg border border-outline-variant/60 bg-card p-4 shadow-elevated",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          <p className="mb-3 text-sm font-semibold text-brand-deep">{UI_TEXT.SELECT_PERIOD}</p>
          {showJumpToThisMonth ? (
            <button
              type="button"
              onClick={jumpToThisMonth}
              className="mb-3 w-full rounded-lg border border-primary-main/30 bg-primary-soft px-3 py-2 text-sm font-semibold text-primary-main transition-colors hover:bg-primary-soft/80"
            >
              {UI_TEXT.THIS_MONTH}
            </button>
          ) : null}
          <div className="space-y-3">
            <label className="block text-xs font-medium text-on-surface-variant">
              {UI_TEXT.VIEW_PERIOD_LABEL_SHORT}
              <Select
                className="mt-1"
                value={viewPeriod}
                onChange={(e) => {
                  const next = e.target.value as ViewPeriod;
                  if (next === VIEW_PERIODS.RANGE) {
                    const start = toStorageDate(rangeStart) || todayStorage();
                    const end = toStorageDate(rangeEnd) || todayStorage();
                    dispatch(
                      setViewPeriod({
                        viewPeriod: next,
                        rangeStart: start,
                        rangeEnd: end < start ? start : end,
                      }),
                    );
                    return;
                  }
                  dispatch(setViewPeriod({ viewPeriod: next }));
                }}
              >
                <option value={VIEW_PERIODS.MONTHLY}>{VIEW_PERIOD_LABELS[VIEW_PERIODS.MONTHLY]}</option>
                <option value={VIEW_PERIODS.YEARLY}>{VIEW_PERIOD_LABELS[VIEW_PERIODS.YEARLY]}</option>
                <option value={VIEW_PERIODS.ALL}>{VIEW_PERIOD_LABELS[VIEW_PERIODS.ALL]}</option>
                {allowRange ? (
                  <option value={VIEW_PERIODS.RANGE}>{VIEW_PERIOD_LABELS[VIEW_PERIODS.RANGE]}</option>
                ) : null}
              </Select>
            </label>

            {viewPeriod === VIEW_PERIODS.MONTHLY && (
              <BudgetyDatePicker
                label={DESIGN_SYSTEM_UI.PERIOD_MONTH}
                value={monthAnchorIso(selectedMonth, selectedYear)}
                views={["year", "month"]}
                openTo="month"
                format={DATE_FORMAT_MONTH_YEAR}
                onChange={(iso) => {
                  if (!iso) return;
                  const [y, m] = iso.split("-").map(Number);
                  if (!y || !m) return;
                  dispatch(
                    setViewPeriod({
                      viewPeriod: VIEW_PERIODS.MONTHLY as ViewPeriod,
                      selectedMonth: m,
                      selectedYear: y,
                    }),
                  );
                }}
              />
            )}

            {viewPeriod === VIEW_PERIODS.YEARLY && (
              <label className="block text-xs font-medium text-on-surface-variant">
                {UI_TEXT.YEAR_LABEL}
                <Select
                  className="mt-1"
                  value={selectedYear}
                  onChange={(e) =>
                    dispatch(
                      setViewPeriod({
                        viewPeriod,
                        selectedMonth,
                        selectedYear: Number(e.target.value),
                      }),
                    )
                  }
                >
                  {yearRange().map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Select>
              </label>
            )}

            {allowRange && viewPeriod === VIEW_PERIODS.RANGE && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <BudgetyDatePicker
                  label={DESIGN_SYSTEM_UI.PERIOD_RANGE_START}
                  value={toStorageDate(rangeStart) || null}
                  views={["year", "month", "day"]}
                  onChange={(nextStart) => {
                    if (!nextStart) return;
                    const end = toStorageDate(rangeEnd) || nextStart;
                    dispatch(
                      setViewPeriod({
                        viewPeriod: VIEW_PERIODS.RANGE as ViewPeriod,
                        rangeStart: nextStart,
                        rangeEnd: end < nextStart ? nextStart : end,
                      }),
                    );
                  }}
                />
                <BudgetyDatePicker
                  label={DESIGN_SYSTEM_UI.PERIOD_RANGE_END}
                  value={toStorageDate(rangeEnd) || null}
                  minDate={toStorageDate(rangeStart) || undefined}
                  views={["year", "month", "day"]}
                  onChange={(nextEnd) => {
                    if (!nextEnd) return;
                    const start = toStorageDate(rangeStart) || nextEnd;
                    dispatch(
                      setViewPeriod({
                        viewPeriod: VIEW_PERIODS.RANGE as ViewPeriod,
                        rangeStart: nextEnd < start ? nextEnd : start,
                        rangeEnd: nextEnd,
                      }),
                    );
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

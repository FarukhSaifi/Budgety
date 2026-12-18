"use client";

import { CURRENCY_SYMBOL, DESIGN_SYSTEM_UI, PERCENTAGE_THRESHOLDS, UI_TEXT } from "@constants";

import { ChevronRightIcon } from "@components/icons";

import { cn } from "@utils/cn";
import { getMonthPacing } from "@utils/monthPacing";

export interface BudgetProgressProps {
  spent: number;
  limit: number;
  formatCurrency: (n: number) => string;
  title?: string;
  onConfigure?: () => void;
  className?: string;
}

export function BudgetProgress({
  spent,
  limit,
  formatCurrency,
  title = UI_TEXT.MONTHLY_BUDGET,
  onConfigure,
  className,
}: BudgetProgressProps) {
  const hasLimit = limit > 0;
  const rawPct = hasLimit ? (spent / limit) * PERCENTAGE_THRESHOLDS.MAX : 0;
  const clampedPct = hasLimit ? Math.min(PERCENTAGE_THRESHOLDS.MAX, Math.max(PERCENTAGE_THRESHOLDS.MIN, rawPct)) : 0;
  const isOver = hasLimit && spent > limit;
  const isNear = hasLimit && !isOver && rawPct >= PERCENTAGE_THRESHOLDS.WARNING;
  const pacing = getMonthPacing();

  return (
    <section className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-brand-deep">{title}</h3>
          <p className="mt-0.5 text-[11px] text-on-surface-variant">
            {DESIGN_SYSTEM_UI.MONTH_PACING.replace("{elapsed}", String(pacing.elapsed))
              .replace("{total}", String(pacing.totalDays))
              .replace("{pct}", String(pacing.percentElapsed))}
          </p>
        </div>
        {!hasLimit && onConfigure ? (
          <button
            type="button"
            onClick={onConfigure}
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary-main transition-colors duration-fast ease-standard hover:text-primary-dark"
          >
            {DESIGN_SYSTEM_UI.SET_UP_BUDGET}
            <ChevronRightIcon className="h-4 w-4" aria-hidden />
          </button>
        ) : hasLimit ? (
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
              isOver
                ? "bg-expense-soft text-expense"
                : isNear
                  ? "bg-warning-soft text-warning"
                  : "bg-income-soft text-income",
            )}
          >
            {isOver
              ? UI_TEXT.BUDGET_STATUS_OVER
              : isNear
                ? UI_TEXT.BUDGET_STATUS_NEAR_LIMIT
                : UI_TEXT.BUDGET_STATUS_GOOD}
          </span>
        ) : null}
      </div>

      {hasLimit ? (
        <>
          <div
            role="progressbar"
            aria-label={title}
            aria-valuemin={PERCENTAGE_THRESHOLDS.MIN}
            aria-valuemax={PERCENTAGE_THRESHOLDS.MAX}
            aria-valuenow={Math.round(clampedPct)}
            className="h-3 overflow-hidden rounded-full bg-surface-container"
          >
            <div
              className={cn(
                "motion-progress-fill h-full rounded-full",
                isOver
                  ? "bg-expense"
                  : isNear
                    ? "bg-warning"
                    : "bg-gradient-to-r from-primary-main to-primary-light",
              )}
              style={{ width: `${clampedPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <p className="tabular-nums text-on-surface-variant">
              {UI_TEXT.SPENT} {CURRENCY_SYMBOL}
              {formatCurrency(spent)} / {CURRENCY_SYMBOL}
              {formatCurrency(limit)}
            </p>
            <p className={cn("font-semibold tabular-nums", isOver ? "text-expense" : "text-brand-deep")}>
              {Math.round(rawPct)}%
            </p>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-on-surface-variant">{DESIGN_SYSTEM_UI.NO_BUDGET_CONFIGURED_HINT}</p>
          {spent > 0 ? (
            <p className="shrink-0 text-xs font-medium tabular-nums text-on-surface-variant">
              {UI_TEXT.SPENT}: {CURRENCY_SYMBOL}
              {formatCurrency(spent)}
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}

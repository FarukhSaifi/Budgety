"use client";

import { CURRENCY_SYMBOL, DESIGN_SYSTEM_UI, UI_TEXT } from "@constants";

import { LightbulbIcon } from "@components/icons";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { cn } from "@utils/cn";

interface SafeToSpendWidgetProps {
  amount: number;
  daysLeft: number;
  dailyAmount: number;
}

/** Real-time disposable income after upcoming bills and savings targets. */
export function SafeToSpendWidget({ amount, daysLeft, dailyAmount }: SafeToSpendWidgetProps) {
  const { formatCurrency } = useCurrencyFormatter();
  const overcommitted = amount < 0;
  const displayAmount = overcommitted ? Math.abs(amount) : amount;
  const displayDaily = overcommitted ? 0 : Math.max(0, dailyAmount);

  return (
    <section className="rounded-lg border border-outline-variant/60 bg-gradient-to-br from-primary-soft/35 via-card to-card p-card-pad shadow-card">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary-main">
          <LightbulbIcon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-label text-on-surface-variant">{UI_TEXT.SAFE_TO_SPEND}</h3>
          {overcommitted ? (
            <p className="mt-1.5 text-lg font-bold tracking-tight tabular-nums text-warning">
              {DESIGN_SYSTEM_UI.SAFE_TO_SPEND_OVERCOMMITTED.replace(
                "{amount}",
                `${CURRENCY_SYMBOL}${formatCurrency(displayAmount)}`,
              )}
            </p>
          ) : (
            <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-brand-deep">
              {CURRENCY_SYMBOL}
              {formatCurrency(displayAmount)}
            </p>
          )}
          <p className="mt-1 text-xs text-on-surface-variant">{DESIGN_SYSTEM_UI.SAFE_TO_SPEND_FORMULA}</p>
          <p
            className={cn(
              "mt-1 text-xs tabular-nums text-on-surface-variant",
              overcommitted && "text-warning/90",
            )}
          >
            {daysLeft > 0
              ? overcommitted
                ? `Review bills and budgets · ${daysLeft} days left this month`
                : `≈ ${CURRENCY_SYMBOL}${formatCurrency(displayDaily)} / day · ${daysLeft} days left this month`
              : "End of month — review upcoming bills and goals"}
          </p>
        </div>
      </div>
    </section>
  );
}
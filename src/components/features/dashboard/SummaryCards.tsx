"use client";

import { memo, type ReactNode } from "react";

import { CURRENCY_SYMBOL, DESIGN_SYSTEM_UI, UI_TEXT } from "@constants";

import {
  AccountBalanceIcon,
  ArrowDownwardIcon,
  ArrowUpwardIcon,
  CheckCircleIcon,
  WarningIcon,
} from "@components/icons";
import type { IconComponent } from "@components/icons/types";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useUiPeriod } from "@hooks/useUiPeriod";
import { cn } from "@utils/cn";

interface SummaryCardsProps {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

interface SummaryCard {
  title: string;
  formattedValue: string;
  valueClassName?: string;
  hint: ReactNode;
  Icon: IconComponent;
  iconWrap: string;
  watermark: string;
}

function SummaryCards({ totalIncome, totalExpense, balance }: SummaryCardsProps) {
  const { formatCurrency } = useCurrencyFormatter();
  const { periodLabel } = useUiPeriod();
  const isDeficit = balance < 0;
  const savingsRate =
    totalIncome > 0 && balance > 0 ? Math.min(100, Math.round((balance / totalIncome) * 100)) : null;

  const cards: SummaryCard[] = [
    {
      title: UI_TEXT.NET_BALANCE,
      formattedValue: `${isDeficit ? UI_TEXT.EXPENSE_SYMBOL : ""}${CURRENCY_SYMBOL}${formatCurrency(Math.abs(balance))}`,
      valueClassName: isDeficit ? "text-expense" : "text-brand-deep",
      hint: (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-on-surface-variant">
            {DESIGN_SYSTEM_UI.NET_BALANCE_EQUATION.replace("{period}", periodLabel)}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
          {isDeficit ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-expense-soft px-2.5 py-1 text-[11px] font-semibold text-expense">
              <WarningIcon className="h-3 w-3" aria-hidden />
              {DESIGN_SYSTEM_UI.DEFICIT_BADGE}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-income-soft px-2.5 py-1 text-[11px] font-semibold text-income">
              <CheckCircleIcon className="h-3 w-3" aria-hidden />
              {totalIncome > 0 ? DESIGN_SYSTEM_UI.SURPLUS_BADGE : UI_TEXT.AVAILABLE_BALANCE}
            </span>
          )}
          {savingsRate !== null ? (
            <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold tabular-nums text-primary-main">
              {DESIGN_SYSTEM_UI.SAVINGS_RATE_PILL.replace("{rate}", String(savingsRate))}
            </span>
          ) : null}
          </div>
        </div>
      ),
      Icon: AccountBalanceIcon,
      iconWrap: isDeficit ? "bg-expense-soft text-expense" : "bg-primary-soft/70 text-primary-main",
      watermark: isDeficit ? "text-expense-soft" : "text-primary-soft",
    },
    {
      title: UI_TEXT.TOTAL_INCOME,
      formattedValue: `${UI_TEXT.INCOME_SYMBOL}${CURRENCY_SYMBOL}${formatCurrency(totalIncome)}`,
      valueClassName: "text-brand-deep",
      hint: <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">{UI_TEXT.THIS_PERIOD}</span>,
      Icon: ArrowUpwardIcon,
      iconWrap: "bg-income-soft text-income",
      watermark: "text-income-soft",
    },
    {
      title: UI_TEXT.TOTAL_EXPENSES,
      formattedValue: `${totalExpense > 0 ? UI_TEXT.EXPENSE_SYMBOL : ""}${CURRENCY_SYMBOL}${formatCurrency(totalExpense)}`,
      valueClassName: "text-brand-deep",
      hint: <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">{UI_TEXT.THIS_PERIOD}</span>,
      Icon: ArrowDownwardIcon,
      iconWrap: "bg-expense-soft text-expense",
      watermark: "text-expense-soft",
    },
  ];

  return (
    <section aria-label={DESIGN_SYSTEM_UI.SUMMARY_STRIP}>
      <div className="grid grid-cols-1 gap-3 phone-lg:grid-cols-2 md:gap-4 lg:grid-cols-3">
        {cards.map((card, index) => {
          const Icon = card.Icon;
          return (
            <div
              key={card.title}
              className={cn(
                "relative overflow-hidden rounded-lg border border-outline-variant/60 bg-card p-card-pad shadow-card",
                index === 0 && "phone-lg:col-span-2 lg:col-span-1",
              )}
            >
              <Icon
                className={`pointer-events-none absolute -right-1 -top-1 h-24 w-24 opacity-25 ${card.watermark}`}
                aria-hidden
              />
              <div className="relative">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <p className="text-label text-on-surface-variant">{card.title}</p>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${card.iconWrap}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                </div>
                <p
                  className={cn(
                    "text-2xl font-bold tracking-tight tabular-nums md:text-display",
                    card.valueClassName ?? "text-brand-deep",
                  )}
                >
                  {card.formattedValue}
                </p>
                <div className="mt-3">{card.hint}</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default memo(SummaryCards);

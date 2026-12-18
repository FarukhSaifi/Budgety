"use client";

import type { ReactNode } from "react";

import { CURRENCY_SYMBOL, TRANSACTION_TYPES, UI_TEXT } from "@constants";

import { cn } from "@utils/cn";

import type { Transaction } from "@/types";

import { TransactionItem } from "./TransactionItem";

export interface TransactionGroupProps {
  dateLabel: string;
  dayNumber?: string;
  transactions: Transaction[];
  formatCurrency: (n: number) => string;
  onSelect?: (t: Transaction) => void;
  className?: string;
  empty?: ReactNode;
}

export function TransactionGroup({
  dateLabel,
  dayNumber,
  transactions,
  formatCurrency,
  onSelect,
  className,
  empty,
}: TransactionGroupProps) {
  if (transactions.length === 0) return empty ? <>{empty}</> : null;

  const dayNet = transactions.reduce((sum, t) => {
    const amount = Math.abs(Number(t.amount) || 0);
    return sum + (t.type === TRANSACTION_TYPES.INCOME ? amount : -amount);
  }, 0);
  const isNetPositive = dayNet > 0;
  const dayNetLabel = `${dayNet >= 0 ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL}${CURRENCY_SYMBOL}${formatCurrency(Math.abs(dayNet))}`;

  return (
    <section
      className={cn(
        "space-y-1 [content-visibility:auto] [contain-intrinsic-size:auto_8rem]",
        className,
      )}
    >
      <div className="mb-2.5 flex items-baseline justify-between gap-2 border-b border-outline-variant/40 pb-1.5">
        <h3 className="text-xs font-bold text-on-surface-variant">
          {dayNumber ? (
            <>
              <span className="tabular-nums text-brand-deep">{dayNumber}</span> {dateLabel}
            </>
          ) : (
            dateLabel
          )}
        </h3>
        <span
          className={cn(
            "shrink-0 text-xs font-semibold tabular-nums",
            isNetPositive ? "text-income" : "text-on-surface-variant",
          )}
        >
          {dayNetLabel}
        </span>
      </div>
      <ul className="space-y-1">
        {transactions.map((t) => (
          <li key={t.id}>
            <TransactionItem
              transaction={t}
              formatCurrency={formatCurrency}
              onClick={onSelect ? () => onSelect(t) : undefined}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

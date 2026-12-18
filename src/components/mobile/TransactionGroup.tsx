"use client";

import type { ReactNode } from "react";

import { CURRENCY_SYMBOL, FONT_NUMERIC, TRANSACTION_TYPES, UI_TEXT } from "@constants";

import { Text } from "@ui";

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
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-outline-variant/35 pb-2">
        <Text variant="caption" component="h3" color="muted" className="min-w-0 truncate !font-medium">
          {dayNumber ? (
            <>
              <span className={cn(FONT_NUMERIC.CLASS, "font-semibold text-brand-deep")}>{dayNumber}</span>{" "}
              {dateLabel}
            </>
          ) : (
            dateLabel
          )}
        </Text>
        <Text
          variant="caption"
          className={cn(
            FONT_NUMERIC.CLASS_AMOUNT,
            "shrink-0 whitespace-nowrap font-semibold",
            isNetPositive ? "text-income" : dayNet < 0 ? "text-expense" : "text-on-surface-variant",
          )}
        >
          {dayNetLabel}
        </Text>
      </div>
      <ul className="flex flex-col gap-2">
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

"use client";

import { useMemo } from "react";

import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";

import { CURRENCY_SYMBOL, DESIGN_SYSTEM_UI, TRANSACTION_TYPES, UI_TEXT } from "@constants";

import { Chip } from "@ui";

import { useDateFormatter } from "@hooks/useDateFormatter";
import { cn } from "@utils/cn";
import { getCategoryChartColor } from "@utils/colorUtils";

import type { Transaction } from "@/types";

const columnHelper = legacyCreateColumnHelper<Transaction>();

export type TransactionColumnOptions = {
  formatCurrency: (n: number) => string;
  formatDate: (date: string | null | undefined) => string;
  /** Compact density for dashboard recent activity. */
  compact?: boolean;
};

/**
 * Shared column defs for transactions ledger + dashboard recent table.
 * Values only — mobile list reuses the same fields via TransactionListRow / TransactionGroup.
 */
export function createTransactionColumns(options: TransactionColumnOptions) {
  const { formatCurrency, formatDate, compact = false } = options;

  return columnHelper.columns([
    columnHelper.accessor("date", {
      id: "date",
      header: UI_TEXT.DATE,
      size: compact ? 100 : 120,
      cell: (info) => (
        <span className="text-sm text-on-surface-variant tabular-nums">{formatDate(info.getValue())}</span>
      ),
    }),
    columnHelper.accessor((row) => row.title || row.description || "", {
      id: "title",
      header: UI_TEXT.DESCRIPTION,
      cell: (info) => {
        const row = info.row.original;
        const metaParts = [
          row.paymentMode,
          row.isRecurring ? UI_TEXT.RECURRING : null,
          row.imported ? DESIGN_SYSTEM_UI.IMPORTED_BADGE : null,
        ].filter(Boolean);
        return (
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-brand-deep">
              {info.getValue() || DESIGN_SYSTEM_UI.UNTITLED_TRANSACTION}
            </p>
            {!compact && metaParts.length > 0 ? (
              <p className="mt-0.5 truncate text-xs text-on-surface-variant">{metaParts.join(" · ")}</p>
            ) : null}
          </div>
        );
      },
    }),
    columnHelper.accessor("category", {
      id: "category",
      header: UI_TEXT.CATEGORY_PLACEHOLDER,
      size: compact ? 120 : 150,
      cell: (info) => {
        const label = info.getValue() || DESIGN_SYSTEM_UI.UNCATEGORIZED;
        const dotColor = getCategoryChartColor(label, 0);
        return (
          <Chip
            as="span"
            tone="neutral"
            size="sm"
            leftIcon={
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: dotColor }}
                aria-hidden
              />
            }
          >
            {label}
          </Chip>
        );
      },
    }),
    columnHelper.accessor("amount", {
      id: "amount",
      header: UI_TEXT.AMOUNT,
      size: compact ? 115 : 135,
      meta: { align: "right" },
      cell: (info) => {
        const row = info.row.original;
        const isIncome = row.type === TRANSACTION_TYPES.INCOME;
        const amount = Math.abs(Number(info.getValue()) || 0);
        return (
          <span
            className={cn(
              "block text-right text-sm font-semibold tabular-nums",
              isIncome ? "text-income" : "text-expense",
            )}
          >
            {isIncome ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL}
            {CURRENCY_SYMBOL}
            {formatCurrency(amount)}
          </span>
        );
      },
    }),
  ]);
}

export type TransactionColumns = ReturnType<typeof createTransactionColumns>;

/** Hook-friendly factory so date formatting stays consistent with `useDateFormatter`. */
export function useTransactionColumns(
  formatCurrency: (n: number) => string,
  options?: { compact?: boolean },
): TransactionColumns {
  const { formatDate } = useDateFormatter();
  const compact = options?.compact ?? false;
  return useMemo(
    () =>
      createTransactionColumns({
        formatCurrency,
        formatDate: (d) => formatDate(d, "short"),
        compact,
      }),
    [formatCurrency, formatDate, compact],
  );
}

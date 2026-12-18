"use client";

import { useMemo } from "react";

import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";

import {
  CURRENCY_SYMBOL,
  DESIGN_SYSTEM_UI,
  FONT_NUMERIC,
  TRANSACTION_TYPE_LABELS,
  TRANSACTION_TYPES,
  UI_TEXT,
} from "@constants";

import { Chip, SourceMetaLine, Text } from "@ui";

import { useDateFormatter } from "@hooks/useDateFormatter";
import { formatCardLabel } from "@utils/cardIdentity";
import { cn } from "@utils/cn";
import { getCategoryChartColor } from "@utils/colorUtils";

import type { Transaction } from "@/types";

const columnHelper = legacyCreateColumnHelper<Transaction>();

export type TransactionColumnOptions = {
  formatCurrency: (n: number) => string;
  formatDate: (date: string | null | undefined) => string;
  /** Compact density for dashboard recent activity. */
  compact?: boolean;
  /** Full desktop ledger (Transactions screen) — extra columns and richer cells. */
  ledger?: boolean;
};

function ledgerTagParts(row: Transaction): string[] {
  return [
    row.isRecurring ? UI_TEXT.RECURRING : null,
    row.imported ? DESIGN_SYSTEM_UI.IMPORTED_BADGE : null,
    row.taxDeductible ? UI_TEXT.TAX_DEDUCTIBLE : null,
    row.isShared ? UI_TEXT.SHARED_EXPENSE : null,
  ].filter((p): p is string => Boolean(p));
}

/**
 * Shared column defs for transactions ledger + dashboard recent table.
 * Values only — mobile list reuses the same fields via TransactionListRow / TransactionGroup.
 */
export function createTransactionColumns(options: TransactionColumnOptions) {
  const { formatCurrency, formatDate, compact = false, ledger = false } = options;
  const showDescriptionMeta = ledger || !compact;

  const columns = [
    columnHelper.accessor("date", {
      id: "date",
      header: UI_TEXT.DATE,
      size: ledger ? 112 : compact ? 100 : 120,
      cell: (info) => (
        <span
          className={cn(
            FONT_NUMERIC.CLASS,
            "block text-sm text-on-surface-variant",
            ledger && "whitespace-nowrap",
          )}
        >
          {formatDate(info.getValue())}
        </span>
      ),
    }),
    columnHelper.accessor((row) => row.title || row.description || "", {
      id: "title",
      header: UI_TEXT.DESCRIPTION,
      size: ledger ? 280 : undefined,
      cell: (info) => {
        const row = info.row.original;
        const primary = info.getValue() || DESIGN_SYSTEM_UI.UNTITLED_TRANSACTION;
        const secondary =
          row.description && row.description.trim() !== row.title?.trim()
            ? row.description.trim()
            : null;
        const cardLabel = formatCardLabel(row.cardIssuer, row.cardLast4, row.cardKind);
        const metaParts = ledger
          ? secondary
            ? [secondary]
            : []
          : [
              cardLabel,
              row.paymentMode,
              row.isRecurring ? UI_TEXT.RECURRING : null,
              row.imported ? DESIGN_SYSTEM_UI.IMPORTED_BADGE : null,
            ].filter(Boolean);
        return (
          <div className="min-w-0 max-w-md">
            <Text variant="body" truncate className="!text-sm !font-medium">
              {primary}
            </Text>
            {showDescriptionMeta && metaParts.length > 0 ? (
              <SourceMetaLine parts={metaParts} className="mt-0.5" />
            ) : null}
          </div>
        );
      },
    }),
    ...(ledger
      ? [
          columnHelper.accessor("type", {
            id: "type",
            header: UI_TEXT.TYPE_LABEL,
            size: 100,
            cell: (info) => {
              const isIncome = info.getValue() === TRANSACTION_TYPES.INCOME;
              return (
                <Chip as="span" size="sm" tone={isIncome ? "income" : "expense"}>
                  {TRANSACTION_TYPE_LABELS[info.getValue()]}
                </Chip>
              );
            },
          }),
        ]
      : []),
    columnHelper.accessor("category", {
      id: "category",
      header: UI_TEXT.CATEGORY_PLACEHOLDER,
      size: ledger ? 140 : compact ? 120 : 150,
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
    ...(ledger
      ? [
          columnHelper.accessor((row) => row.paymentMode || row.mode || "", {
            id: "payment",
            header: DESIGN_SYSTEM_UI.LEDGER_PAYMENT_HEADER,
            size: 150,
            cell: (info) => {
              const row = info.row.original;
              const mode = info.getValue() || UI_TEXT.NOT_AVAILABLE;
              const cardLabel = formatCardLabel(row.cardIssuer, row.cardLast4, row.cardKind);
              return (
                <div className="min-w-0">
                  <Text variant="caption" className="!text-sm !font-medium text-brand-deep">
                    {mode}
                  </Text>
                  {cardLabel ? <SourceMetaLine parts={[cardLabel]} className="mt-0.5" /> : null}
                </div>
              );
            },
          }),
          columnHelper.display({
            id: "tags",
            header: DESIGN_SYSTEM_UI.LEDGER_TAGS_HEADER,
            size: 160,
            cell: ({ row }) => {
              const parts = ledgerTagParts(row.original);
              if (parts.length === 0) {
                return (
                  <Text variant="caption" className="text-on-surface-variant">
                    —
                  </Text>
                );
              }
              return (
                <div className="flex min-w-0 flex-wrap gap-1">
                  {parts.map((label) => (
                    <Chip key={label} as="span" size="sm" tone="neutral" className="max-w-full truncate">
                      {label}
                    </Chip>
                  ))}
                </div>
              );
            },
          }),
        ]
      : []),
    columnHelper.accessor("amount", {
      id: "amount",
      header: UI_TEXT.AMOUNT,
      size: ledger ? 128 : compact ? 115 : 135,
      meta: { align: "right" },
      cell: (info) => {
        const row = info.row.original;
        const isIncome = row.type === TRANSACTION_TYPES.INCOME;
        const amount = Math.abs(Number(info.getValue()) || 0);
        return (
          <span
            className={cn(
              FONT_NUMERIC.CLASS_AMOUNT,
              "block text-right text-sm font-semibold",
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
  ];

  return columnHelper.columns(columns);
}

export type TransactionColumns = ReturnType<typeof createTransactionColumns>;

/** Hook-friendly factory so date formatting stays consistent with `useDateFormatter`. */
export function useTransactionColumns(
  formatCurrency: (n: number) => string,
  options?: { compact?: boolean; ledger?: boolean },
): TransactionColumns {
  const { formatDate } = useDateFormatter();
  const compact = options?.compact ?? false;
  const ledger = options?.ledger ?? false;
  return useMemo(
    () =>
      createTransactionColumns({
        formatCurrency,
        formatDate: (d) => formatDate(d, ledger ? "numeric" : "short"),
        compact,
        ledger,
      }),
    [formatCurrency, formatDate, compact, ledger],
  );
}
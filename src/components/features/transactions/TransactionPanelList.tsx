"use client";

import { TransactionListRow } from "@components/features/transactions/TransactionListRow";

import { cn } from "@utils/cn";

import type { Transaction } from "@/types";

export interface TransactionPanelListProps {
  transactions: Transaction[];
  formatCurrency: (n: number) => string;
  onSelect?: (transaction: Transaction) => void;
  className?: string;
  /** Extra classes on each row (padding inside widget shells). */
  rowClassName?: string;
}

/** Divided rows for DashboardWidget / SurfaceCard — no nested card borders. */
export function TransactionPanelList({
  transactions,
  formatCurrency,
  onSelect,
  className,
  rowClassName,
}: TransactionPanelListProps) {
  return (
    <ul className={cn("m-0 list-none divide-y divide-outline-variant/40 p-0", className)}>
      {transactions.map((transaction) => (
        <li key={transaction.id}>
          <TransactionListRow
            transaction={transaction}
            formatCurrency={formatCurrency}
            variant="recent"
            surface="plain"
            onClick={onSelect ? () => onSelect(transaction) : undefined}
            className={cn("px-3 py-3 sm:px-card-pad", rowClassName)}
          />
        </li>
      ))}
    </ul>
  );
}
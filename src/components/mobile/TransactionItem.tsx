"use client";

import { TransactionListRow } from "@components/features/transactions/TransactionListRow";

import type { Transaction } from "@/types";

export interface TransactionItemProps {
  transaction: Transaction;
  formatCurrency: (n: number) => string;
  onClick?: () => void;
  className?: string;
  /** `feed` = calendar / mobile groups; `panel` = inside another card (analytics, dashboard). */
  layout?: "feed" | "panel";
}

/** Stitch transactions-feed row (circular icon tile). */
export function TransactionItem({
  transaction,
  formatCurrency,
  onClick,
  className,
  layout = "feed",
}: TransactionItemProps) {
  const inPanel = layout === "panel";
  return (
    <TransactionListRow
      transaction={transaction}
      formatCurrency={formatCurrency}
      onClick={onClick}
      variant={inPanel ? "recent" : "list"}
      surface={inPanel ? "plain" : "card"}
      className={className}
    />
  );
}

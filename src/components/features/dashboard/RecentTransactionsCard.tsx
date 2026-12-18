"use client";

import { useMemo, useState } from "react";

import Link from "next/link";


import { DESIGN_SYSTEM_UI, DISPLAY_LIMITS, UI_TEXT } from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { Button } from "@common";

import { DashboardWidget } from "@components/features/dashboard/DashboardWidget";
import { TransactionListRow } from "@components/features/transactions/TransactionListRow";
import { TransactionsDataTable } from "@components/features/transactions/TransactionsDataTable";
import { TransactionModal } from "@components/screens/transactions/TransactionModal";
import { useAddTransaction } from "@components/shell/AddTransactionProvider";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useAppSelector } from "@store/hooks";
import { compareByDateThenCreatedAt } from "@utils/dateUtils";

import type { Transaction } from "@/types";

export interface RecentTransactionsCardProps {
  limit?: number;
  className?: string;
}

export function RecentTransactionsCard({
  limit = DISPLAY_LIMITS.PREVIEW_ITEMS,
  className,
}: RecentTransactionsCardProps) {
  const transactions = useAppSelector((s) => s.transactions.items);
  const { formatCurrency } = useCurrencyFormatter();
  const { openAdd } = useAddTransaction();
  const [editing, setEditing] = useState<Transaction | null>(null);

  const recent = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => -compareByDateThenCreatedAt(a, b))
        .slice(0, limit),
    [transactions, limit],
  );

  return (
    <>
      <DashboardWidget
        title={DESIGN_SYSTEM_UI.RECENT_ACTIVITY}
        className={className}
        action={
          <Link
            href={APP_ROUTES.transactions}
            className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary-main transition-colors hover:text-primary-dark"
          >
            {UI_TEXT.VIEW_ALL}
          </Link>
        }
      >
        {recent.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-2 py-6 text-center">
            <p className="text-sm text-on-surface-variant">{UI_TEXT.NO_TRANSACTIONS}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button size="sm" onClick={openAdd}>
                {UI_TEXT.ADD_TRANSACTION}
              </Button>
              <Link
                href={APP_ROUTES.transactionsImport}
                className="inline-flex min-h-9 items-center rounded-lg border border-outline-variant/60 bg-card px-3 text-xs font-semibold text-brand-deep"
              >
                {UI_TEXT.IMPORT_BANK_STATEMENT}
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Phone: card-stack rows (same field model as table columns) */}
            <ul className="divide-y divide-outline-variant/40 md:hidden">
              {recent.map((tx) => (
                <li key={tx.id}>
                  <TransactionListRow
                    transaction={tx}
                    formatCurrency={formatCurrency}
                    variant="recent"
                    onClick={() => setEditing(tx)}
                  />
                </li>
              ))}
            </ul>
            {/* md+: compact TanStack table */}
            <div className="hidden md:block">
              <TransactionsDataTable
                rows={recent}
                compact
                bare
                onRowClick={(tx) => setEditing(tx)}
                emptyMessage={UI_TEXT.NO_TRANSACTIONS}
                className="rounded-md"
              />
            </div>
          </>
        )}
      </DashboardWidget>

      <TransactionModal open={Boolean(editing)} onClose={() => setEditing(null)} transaction={editing} />
    </>
  );
}

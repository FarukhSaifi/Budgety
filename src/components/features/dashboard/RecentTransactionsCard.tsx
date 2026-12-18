"use client";

import { useMemo, useState } from "react";

import Box from "@mui/material/Box";
import Link from "next/link";
import { useRouter } from "next/navigation";


import { DESIGN_SYSTEM_UI, DISPLAY_LIMITS, UI_TEXT } from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { Button } from "@common";

import { SkeletonBlock, Stack, Text } from "@ui";

import { DashboardWidget } from "@components/features/dashboard/DashboardWidget";
import { TransactionPanelList } from "@components/features/transactions/TransactionPanelList";
import { TransactionsDataTable } from "@components/features/transactions/TransactionsDataTable";
import { TransactionModal } from "@components/screens/transactions/TransactionModal";
import { useAddTransaction } from "@components/shell/AddTransactionProvider";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useAppSelector } from "@store/hooks";
import { cn } from "@utils/cn";
import { compareByDateThenCreatedAt } from "@utils/dateUtils";

import type { Transaction } from "@/types";

export interface RecentTransactionsCardProps {
  limit?: number;
  className?: string;
  /** Reserved-height skeleton while priority dashboard data loads. */
  loading?: boolean;
}

export function RecentTransactionsCard({
  limit = DISPLAY_LIMITS.PREVIEW_ITEMS,
  className,
  loading = false,
}: RecentTransactionsCardProps) {
  const transactions = useAppSelector((s) => s.transactions.items);
  const { formatCurrency } = useCurrencyFormatter();
  const { openAdd } = useAddTransaction();
  const router = useRouter();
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
        flushList
        title={DESIGN_SYSTEM_UI.RECENT_ACTIVITY}
        className={cn(loading && "min-h-[431px]", className)}
        action={
          <Link
            href={APP_ROUTES.transactions}
            className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary-main transition-colors hover:text-primary-dark"
          >
            {UI_TEXT.VIEW_ALL}
          </Link>
        }
      >
        {loading ? (
          <SkeletonBlock
            className="w-full !border-0 !bg-transparent !p-0 !shadow-none"
            minHeightClassName="min-h-[360px]"
            label={DESIGN_SYSTEM_UI.LOADING_ROWS}
          />
        ) : recent.length === 0 ? (
          <Stack spacing={2} alignItems="center" className="px-2 py-6 text-center">
            <Text variant="caption">{UI_TEXT.NO_TRANSACTIONS}</Text>
            <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="center">
              <Button size="sm" onClick={openAdd}>
                {UI_TEXT.ADD_TRANSACTION}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push(APP_ROUTES.transactionsImport)}
              >
                {UI_TEXT.IMPORT_BANK_STATEMENT}
              </Button>
            </Stack>
          </Stack>
        ) : (
          <>
            <Box className="md:hidden">
              <TransactionPanelList
                transactions={recent}
                formatCurrency={formatCurrency}
                onSelect={setEditing}
              />
            </Box>
            <Box className="hidden md:block">
              <TransactionsDataTable
                rows={recent}
                compact
                bare
                onRowClick={(tx) => setEditing(tx)}
                emptyMessage={UI_TEXT.NO_TRANSACTIONS}
                className="rounded-md"
              />
            </Box>
          </>
        )}
      </DashboardWidget>

      <TransactionModal open={Boolean(editing)} onClose={() => setEditing(null)} transaction={editing} />
    </>
  );
}

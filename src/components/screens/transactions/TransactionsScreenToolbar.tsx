"use client";

import { DesktopOnly, MobileOnly } from "@ui";

import { TransactionsToolbarDesktop } from "./TransactionsToolbarDesktop";
import { TransactionsToolbarMobile } from "./TransactionsToolbarMobile";
import type { TransactionsToolbarMobileProps } from "./TransactionsToolbarMobile";

export type TransactionsScreenToolbarProps = TransactionsToolbarMobileProps & {
  onAddTransaction: () => void;
};

/** Transactions page top chrome: separate mobile vs desktop toolbars. */
export function TransactionsScreenToolbar({
  canShiftPeriod,
  periodLabel,
  onShiftPeriod,
  shiftPrevLabel,
  shiftNextLabel,
  viewType,
  onToggleListCalendar,
  searchOpen,
  onToggleSearch,
  onAddTransaction,
}: TransactionsScreenToolbarProps) {
  const shared = {
    canShiftPeriod,
    periodLabel,
    onShiftPeriod,
    shiftPrevLabel,
    shiftNextLabel,
    viewType,
    onToggleListCalendar,
    searchOpen,
    onToggleSearch,
  };

  return (
    <>
      <DesktopOnly>
        <TransactionsToolbarDesktop {...shared} onAddTransaction={onAddTransaction} />
      </DesktopOnly>
      <MobileOnly>
        <TransactionsToolbarMobile {...shared} />
      </MobileOnly>
    </>
  );
}
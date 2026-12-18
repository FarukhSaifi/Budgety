"use client";

import { DesktopOnly, MobileOnly } from "@ui";

import { BillsHeaderActionsDesktop } from "./BillsHeaderActionsDesktop";
import type { BillsHeaderActionsDesktopProps } from "./BillsHeaderActionsDesktop";
import { BillsHeaderActionsMobile } from "./BillsHeaderActionsMobile";
import type { BillsHeaderActionsMobileProps } from "./BillsHeaderActionsMobile";

export type BillsSectionHeaderActionsProps = BillsHeaderActionsDesktopProps &
  BillsHeaderActionsMobileProps;

/** Bills page `Section` actions: separate mobile vs desktop chrome. */
export function BillsSectionHeaderActions({
  calendarOpen,
  onToggleCalendar,
  onAddRecurring,
  onAddBill,
  searchOpen,
  onToggleSearch,
}: BillsSectionHeaderActionsProps) {
  return (
    <>
      <MobileOnly>
        <BillsHeaderActionsMobile searchOpen={searchOpen} onToggleSearch={onToggleSearch} />
      </MobileOnly>
      <DesktopOnly>
        <BillsHeaderActionsDesktop
          calendarOpen={calendarOpen}
          onToggleCalendar={onToggleCalendar}
          onAddRecurring={onAddRecurring}
          onAddBill={onAddBill}
        />
      </DesktopOnly>
    </>
  );
}
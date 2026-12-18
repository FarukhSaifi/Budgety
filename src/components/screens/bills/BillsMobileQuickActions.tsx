"use client";

import { UI_TEXT } from "@constants";

import { Button } from "@ui";

import { CalendarMonthIcon } from "@components/icons";

import { BillsAddBillPrimaryCta } from "./BillsAddBillPrimaryCta";

export interface BillsMobileQuickActionsProps {
  calendarOpen: boolean;
  onToggleCalendar: () => void;
  onAddBill: () => void;
}

/** Below-tabs quick actions on mobile (add bill + calendar toggle). */
export function BillsMobileQuickActions({
  calendarOpen,
  onToggleCalendar,
  onAddBill,
}: BillsMobileQuickActionsProps) {
  return (
    <div className="mt-4 flex gap-2 md:hidden">
      <BillsAddBillPrimaryCta onClick={onAddBill} fullWidth />
      <Button
        size="sm"
        variant="outline"
        className="shrink-0"
        leftIcon={<CalendarMonthIcon className="h-4 w-4" />}
        onClick={onToggleCalendar}
        aria-label={calendarOpen ? UI_TEXT.HIDE_CALENDAR : UI_TEXT.SHOW_CALENDAR}
        aria-pressed={calendarOpen}
      />
    </div>
  );
}
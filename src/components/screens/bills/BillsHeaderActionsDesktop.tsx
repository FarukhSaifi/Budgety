"use client";

import { DESIGN_SYSTEM_UI, ICON_SYSTEM, UI_TEXT } from "@constants";

import { Button } from "@ui";

import { CalendarMonthIcon, EventRepeatIcon } from "@components/icons";

import { BillsAddBillPrimaryCta } from "./BillsAddBillPrimaryCta";

export interface BillsHeaderActionsDesktopProps {
  calendarOpen: boolean;
  onToggleCalendar: () => void;
  onAddRecurring: () => void;
  onAddBill: () => void;
}

export function BillsHeaderActionsDesktop({
  calendarOpen,
  onToggleCalendar,
  onAddRecurring,
  onAddBill,
}: BillsHeaderActionsDesktopProps) {
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0 whitespace-nowrap"
        leftIcon={<CalendarMonthIcon className={ICON_SYSTEM.SIZE_CLASS.xs} />}
        onClick={onToggleCalendar}
        aria-label={calendarOpen ? UI_TEXT.HIDE_CALENDAR : UI_TEXT.SHOW_CALENDAR}
        aria-pressed={calendarOpen}
      >
        <span className="xl:hidden">{DESIGN_SYSTEM_UI.CALENDAR_VIEW_SHORT}</span>
        <span className="hidden xl:inline">
          {calendarOpen ? UI_TEXT.HIDE_CALENDAR : UI_TEXT.SHOW_CALENDAR}
        </span>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0 whitespace-nowrap"
        leftIcon={<EventRepeatIcon className={ICON_SYSTEM.SIZE_CLASS.xs} />}
        onClick={onAddRecurring}
        aria-label={UI_TEXT.ADD_RECURRING_TRANSACTION_TITLE}
      >
        <span className="xl:hidden">{DESIGN_SYSTEM_UI.ADD_RECURRING_CTA}</span>
        <span className="hidden xl:inline">{UI_TEXT.ADD_RECURRING_TRANSACTION_TITLE}</span>
      </Button>
      <BillsAddBillPrimaryCta onClick={onAddBill} />
    </>
  );
}
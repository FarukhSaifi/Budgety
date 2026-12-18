import { VIEW_PERIODS } from "@constants";

import type { ViewPeriod } from "@/types";

export function isViewingCurrentCalendarMonth(
  viewPeriod: ViewPeriod,
  selectedMonth: number,
  selectedYear: number,
  _rangeStart?: string | Date | null,
  _rangeEnd?: string | Date | null,
): boolean {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  if (viewPeriod === VIEW_PERIODS.MONTHLY) {
    return selectedMonth === currentMonth && selectedYear === currentYear;
  }
  if (viewPeriod === VIEW_PERIODS.YEARLY) {
    return selectedYear === currentYear;
  }
  if (viewPeriod === VIEW_PERIODS.ALL) {
    return false;
  }
  if (viewPeriod === VIEW_PERIODS.RANGE) {
    return false;
  }
  return true;
}
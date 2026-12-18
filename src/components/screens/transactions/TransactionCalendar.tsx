"use client";

import { useEffect, useMemo, useState } from "react";

import { CURRENCY_SYMBOL, FONT_NUMERIC, MONTHS, TRANSACTION_TYPES, UI_TEXT } from "@constants";

import { IconButton, Stack, Text } from "@ui";

import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "@components/icons";
import { TransactionItem } from "@components/mobile";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { cn } from "@utils/cn";
import { daysInMonth, getMonthYear, isCalendarDayToday, startOfMonthDayOfWeek } from "@utils/dateUtils";
import { shiftMonthYear } from "@utils/periodFilter";

import type { Transaction } from "@/types";

export interface TransactionCalendarProps {
  transactions: Transaction[];
  month: number;
  year: number;
  onSelect: (transaction: Transaction) => void;
  /** When true, calendar shows prev/next month controls (yearly / all / range). */
  showMonthNav?: boolean;
  onMonthChange?: (month: number, year: number) => void;
}

export function TransactionCalendar({
  transactions,
  month,
  year,
  onSelect,
  showMonthNav = false,
  onMonthChange,
}: TransactionCalendarProps) {
  const { formatCurrency } = useCurrencyFormatter();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  useEffect(() => {
    setSelectedDay(null);
  }, [month, year]);

  const byDay = useMemo(() => {
    const map = new Map<number, Transaction[]>();
    transactions.forEach((t) => {
      const my = getMonthYear(t.date);
      if (!my || my.month !== month || my.year !== year) return;
      const day = new Date(t.date).getDate();
      const list = map.get(day) ?? [];
      list.push(t);
      map.set(day, list);
    });
    return map;
  }, [transactions, month, year]);

  const dayTransactions = selectedDay != null ? (byDay.get(selectedDay) ?? []) : [];
  const selectedDayNet = dayTransactions.reduce((sum, t) => {
    const amount = Math.abs(Number(t.amount) || 0);
    return sum + (t.type === TRANSACTION_TYPES.INCOME ? amount : -amount);
  }, 0);

  const totalDays = daysInMonth(year, month);
  const leadingBlanks = startOfMonthDayOfWeek(year, month);
  const cells = useMemo(() => {
    const leading = Array.from({ length: leadingBlanks }, (_, slot) => ({
      key: `pad-${year}-${month}-${slot}`,
      day: null as number | null,
    }));
    const days = Array.from({ length: totalDays }, (_, i) => ({
      key: `day-${year}-${month}-${i + 1}`,
      day: i + 1,
    }));
    return [...leading, ...days];
  }, [leadingBlanks, month, totalDays, year]);

  const shiftMonth = (delta: number) => {
    const next = shiftMonthYear(month, year, delta);
    onMonthChange?.(next.month, next.year);
  };

  const formatDayTotal = (dayTotal: number) => {
    const sign = dayTotal >= 0 ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL;
    return `${sign}${formatCurrency(Math.abs(dayTotal), { compact: true })}`;
  };

  const formatDayTotalFull = (dayTotal: number) => {
    const sign = dayTotal >= 0 ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL;
    return `${sign}${CURRENCY_SYMBOL}${formatCurrency(Math.abs(dayTotal), {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })}`;
  };

  const monthTitle = `${MONTHS[month - 1]} ${year}`;

  return (
    <Stack spacing={2} fullWidth>
      <Stack direction="row" alignItems="center" justifyContent="space-between" className="gap-2">
        {showMonthNav ? (
          <IconButton
            onClick={() => shiftMonth(-1)}
            aria-label={UI_TEXT.PREVIOUS_CALENDAR_MONTH}
            className="shrink-0 text-brand-deep"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </IconButton>
        ) : (
          <span className="w-11 shrink-0" aria-hidden />
        )}
        <Text variant="subtitle" component="h2" className="!text-base sm:!text-lg">
          {monthTitle}
        </Text>
        {showMonthNav ? (
          <IconButton
            onClick={() => shiftMonth(1)}
            aria-label={UI_TEXT.NEXT_CALENDAR_MONTH}
            className="shrink-0 text-brand-deep"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </IconButton>
        ) : (
          <span className="w-11 shrink-0" aria-hidden />
        )}
      </Stack>

      <div
        className="grid grid-cols-7 gap-x-0.5 gap-y-1 border-b border-outline-variant/25 pb-2 sm:gap-x-1"
        role="row"
        aria-hidden
      >
        {UI_TEXT.CALENDAR_WEEKDAYS.map((label, i) => (
          <Text
            key={label}
            variant="caption"
            component="div"
            className="py-0.5 text-center !text-[11px] !font-medium uppercase tracking-wide text-on-surface-variant/90 sm:!text-xs sm:normal-case sm:tracking-normal"
            role="columnheader"
          >
            <span className="sm:hidden" aria-hidden>
              {UI_TEXT.CALENDAR_WEEKDAYS_NARROW[i]}
            </span>
            <span className="hidden sm:inline">{label}</span>
            <span className="sr-only sm:hidden">{label}</span>
          </Text>
        ))}
      </div>

      <div
        className="grid grid-cols-7 gap-1 gap-y-1.5 sm:gap-1.5 sm:gap-y-2"
        role="grid"
        aria-label={monthTitle}
      >
        {cells.map(({ key, day }) => {
          if (day === null) {
            return (
              <div
                key={key}
                className="min-h-[2.75rem] sm:aspect-square sm:min-h-[3.25rem]"
                role="gridcell"
              />
            );
          }

          const items = byDay.get(day) ?? [];
          const dayTotal = items.reduce((sum, t) => sum + (t.type === "income" ? t.amount : -t.amount), 0);
          const isSelected = selectedDay === day;
          const isToday = isCalendarDayToday(year, month, day);
          const hasActivity = items.length > 0;
          const compactAmount = hasActivity ? formatDayTotal(dayTotal) : "";
          const fullAmount = hasActivity ? formatDayTotalFull(dayTotal) : "";
          const fullCountLabel = `${items.length} ${UI_TEXT.TRANSACTION_S.toLowerCase()}`;

          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              onClick={() => setSelectedDay(day)}
              className={cn(
                "relative flex min-h-[2.75rem] min-w-0 flex-col items-stretch justify-between overflow-hidden rounded-lg border p-1 transition-colors",
                "touch-manipulation sm:aspect-square sm:min-h-[3.25rem] sm:p-1.5",
                isSelected
                  ? "border-primary-main bg-primary-soft/55 shadow-sm ring-1 ring-primary-main/40 sm:ring-2 sm:ring-primary-main/35"
                  : isToday
                    ? "border-primary-main/45 bg-primary-soft/25 ring-1 ring-primary-main/20 hover:bg-primary-soft/40"
                    : hasActivity
                      ? "border-outline-variant/45 bg-surface-low/50 hover:border-primary-main/30 hover:bg-primary-soft/25"
                      : "border-transparent bg-transparent hover:border-outline-variant/35 hover:bg-surface-low/70",
              )}
              aria-pressed={isSelected}
              aria-current={isToday ? "date" : undefined}
              aria-label={
                hasActivity
                  ? `${isToday ? `${UI_TEXT.TODAY}, ` : ""}${day} ${MONTHS[month - 1]}, ${fullAmount}, ${fullCountLabel}`
                  : `${isToday ? `${UI_TEXT.TODAY}, ` : ""}${day} ${MONTHS[month - 1]}`
              }
              title={hasActivity ? `${fullAmount} · ${fullCountLabel}` : isToday ? UI_TEXT.TODAY : undefined}
            >
              <span
                className={cn(
                  "flex items-center justify-between gap-0.5 leading-none",
                  isToday ? "font-bold text-primary-main" : "font-semibold text-brand-deep",
                )}
              >
                <span className={cn(FONT_NUMERIC.CLASS, "text-sm sm:text-sm")}>{day}</span>
                {isToday ? (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-main" aria-hidden />
                ) : null}
              </span>

              {hasActivity ? (
                <>
                  <span className="mt-auto flex min-w-0 items-center justify-between gap-0.5 sm:hidden">
                    <span
                      className={cn(
                        "h-1.5 min-w-[1.25rem] flex-1 rounded-full",
                        dayTotal >= 0 ? "bg-income/80" : "bg-expense/85",
                      )}
                      aria-hidden
                    />
                    {items.length > 1 ? (
                      <span className={cn(FONT_NUMERIC.CLASS, "shrink-0 text-[10px] font-semibold text-on-surface-variant")}>
                        {UI_TEXT.CALENDAR_MOBILE_TXN_COUNT.replace("{count}", String(items.length))}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-auto hidden min-w-0 flex-col gap-0.5 overflow-hidden text-left sm:flex">
                    <span className="flex items-center gap-0.5" aria-hidden>
                      {items.slice(0, 3).map((t) => (
                        <span
                          key={t.id}
                          className={cn(
                            "h-1.5 w-1.5 shrink-0 rounded-full",
                            t.type === "income" ? "bg-income" : "bg-expense",
                          )}
                        />
                      ))}
                      {items.length > 3 ? (
                        <span className="text-[9px] leading-none text-on-surface-variant">+</span>
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        FONT_NUMERIC.CLASS_AMOUNT,
                        "truncate text-[11px] font-semibold leading-tight",
                        dayTotal >= 0 ? "text-income" : "text-expense",
                      )}
                    >
                      {compactAmount}
                    </span>
                    <span className="truncate text-[10px] leading-tight text-on-surface-variant">
                      {fullCountLabel}
                    </span>
                  </span>
                </>
              ) : (
                <span className="mt-auto block h-1 sm:h-1" aria-hidden />
              )}
            </button>
          );
        })}
      </div>

      {selectedDay != null ? (
        <Stack
          spacing={2}
          className="border-t border-outline-variant/30 pt-3 sm:pt-4"
          role="region"
          aria-label={UI_TEXT.CALENDAR_DAY_TRANSACTIONS}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between" className="gap-2">
            <Stack spacing={0.25} className="min-w-0">
              <Text variant="body" className="!text-sm !font-semibold sm:!text-base">
                {selectedDay} {MONTHS[month - 1]} {year}
              </Text>
              {dayTransactions.length > 0 ? (
                <Text
                  variant="amount"
                  color={selectedDayNet >= 0 ? "income" : "expense"}
                  className="!text-sm"
                >
                  {selectedDayNet >= 0 ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL}
                  {CURRENCY_SYMBOL}
                  {formatCurrency(Math.abs(selectedDayNet), {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })}
                </Text>
              ) : null}
            </Stack>
            <IconButton
              onClick={() => setSelectedDay(null)}
              aria-label={UI_TEXT.CLEAR_FILTER}
              className="shrink-0 text-on-surface-variant"
              touchTarget
            >
              <CloseIcon className="h-4 w-4" />
            </IconButton>
          </Stack>

          {dayTransactions.length === 0 ? (
            <Text variant="caption" color="muted">
              {UI_TEXT.NO_TRANSACTIONS}
            </Text>
          ) : (
            <ul className="flex flex-col gap-2">
              {dayTransactions.map((t) => (
                <li key={t.id}>
                  <TransactionItem
                    transaction={t}
                    formatCurrency={formatCurrency}
                    onClick={() => onSelect(t)}
                  />
                </li>
              ))}
            </ul>
          )}
        </Stack>
      ) : null}
    </Stack>
  );
}
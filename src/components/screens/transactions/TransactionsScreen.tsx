"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";

import Link from "next/link";

import {
  CURRENCY_SYMBOL,
  DESIGN_SYSTEM_UI,
  EXPENSE_CATEGORIES,
  PAGE_LAYOUT,
  TRANSACTION_TYPES,
  UI_MOTION,
  UI_TEXT,
  VIEW_TYPE_LABELS,
  VIEW_TYPES,
} from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { Button, EmptyState, PeriodShiftPill, Spinner, StatCard } from "@common";

import { AskBudgetyTrigger } from "@components/features/chat/AskBudgetyTrigger";
import { TransactionsDataTable } from "@components/features/transactions/TransactionsDataTable";
import {
  AddIcon,
  CalendarTodayIcon,
  CloseIcon,
  CloudUploadIcon,
  ExpandMoreIcon,
  FilterListIcon,
  ListAltIcon,
  ReceiptLongIcon,
  SearchIcon,
  TrendingUpIcon,
} from "@components/icons";
import { FilterPills, SpendSummaryBar, TransactionGroup } from "@components/mobile";
import { useAddTransaction } from "@components/shell/AddTransactionProvider";
import { PeriodPicker } from "@components/shell/PeriodPicker";
import { MobileShellMenuButton } from "@components/shell/ShellMobileNav";

import { periodNeedsCalendarMonthNav, useBudgetCalculations } from "@hooks/useBudgetCalculations";
import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useUiPeriod } from "@hooks/useUiPeriod";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { loadOlderTransactions } from "@store/slices/transactionsSlice";
import { setSearchQuery, setSelectedCategory, setTypeFilter, setViewType } from "@store/slices/uiSlice";
import { cn } from "@utils/cn";
import { getCategoryChartColor } from "@utils/colorUtils";
import { compareByDateThenCreatedAt } from "@utils/dateUtils";
import { hapticTap } from "@utils/feedback";
import { filterByTransactionType } from "@utils/transactionFilters";

import type { Transaction, TransactionFilter, ViewType } from "@/types";

import { TransactionCalendar } from "./TransactionCalendar";
import { TransactionModal } from "./TransactionModal";

function groupByDate(rows: Transaction[]) {
  const map = new Map<string, Transaction[]>();
  rows.forEach((t) => {
    const key = (t.date || "").slice(0, 10) || "unknown";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  });
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
}

/** Stitch mobile group header: "21 Mon 12.2025" */
function formatGroupHeader(isoDay: string): { dayNumber: string; label: string } {
  const d = new Date(isoDay);
  if (Number.isNaN(d.getTime())) return { dayNumber: "", label: isoDay };
  const weekday = d.toLocaleDateString("en-GB", { weekday: "short" });
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return {
    dayNumber: String(d.getDate()).padStart(2, "0"),
    label: `${weekday} ${month}.${year}`,
  };
}

export function TransactionsScreen() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.uid);
  const transactions = useAppSelector((state) => state.transactions.items);
  const txStatus = useAppSelector((state) => state.transactions.status);
  const hasMoreTransactions = useAppSelector((state) => state.transactions.hasMore);
  const loadingOlder = useAppSelector((state) => state.transactions.loadingOlder);
  const { viewType, searchQuery, selectedCategory, typeFilter } = useAppSelector((state) => state.ui);
  const {
    viewPeriod,
    selectedMonth,
    selectedYear,
    rangeStart,
    rangeEnd,
    shiftPeriod,
    canShiftPeriod,
    periodLabel,
    shiftPrevLabel,
    shiftNextLabel,
  } = useUiPeriod();
  const { formatCurrency } = useCurrencyFormatter();

  const [searchOpen, setSearchOpen] = useState(Boolean(searchQuery));
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [compactTable, setCompactTable] = useState(true);
  const { openAdd } = useAddTransaction();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(selectedMonth);
  const [calendarYear, setCalendarYear] = useState(selectedYear);

  const needsOwnCalendarNav = periodNeedsCalendarMonthNav(viewPeriod);

  useEffect(() => {
    setSearchInput(searchQuery);
    if (searchQuery) setSearchOpen(true);
  }, [searchQuery]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (searchInput !== searchQuery) {
        startTransition(() => {
          dispatch(setSearchQuery(searchInput));
        });
      }
    }, UI_MOTION.SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [searchInput, searchQuery, dispatch]);

  useEffect(() => {
    if (!needsOwnCalendarNav) {
      setCalendarMonth(selectedMonth);
      setCalendarYear(selectedYear);
      return;
    }
    // Seed calendar month once when entering multi-month periods.
    setCalendarMonth(selectedMonth);
    setCalendarYear(selectedYear);
  }, [needsOwnCalendarNav, selectedMonth, selectedYear, viewPeriod]);

  const { filteredTransactions, totalExpense, totalIncome } = useBudgetCalculations(
    transactions,
    viewPeriod,
    selectedMonth,
    selectedYear,
    searchQuery,
    rangeStart,
    rangeEnd,
  );

  const isGlobalSearch = Boolean(searchQuery.trim());

  const rows = useMemo(() => {
    const typed = filterByTransactionType(filteredTransactions, typeFilter);
    const categoryKey = String(selectedCategory || "")
      .trim()
      .toLowerCase();
    const byCategory = categoryKey
      ? typed.filter(
          (t) =>
            String(t.category || "")
              .trim()
              .toLowerCase() === categoryKey,
        )
      : typed;
    return [...byCategory].sort((a, b) => -compareByDateThenCreatedAt(a, b));
  }, [filteredTransactions, typeFilter, selectedCategory]);

  const groups = useMemo(() => groupByDate(rows), [rows]);

  /** Categories from the active type tab: All = every txn category; Income/Expense/Transfer = that pool only. */
  const spendSegments = useMemo(() => {
    const pool = filterByTransactionType(filteredTransactions, typeFilter);

    const totals = new Map<string, number>();
    for (const t of pool) {
      const name = String(t.category || "").trim() || EXPENSE_CATEGORIES.OTHER;
      totals.set(name, (totals.get(name) || 0) + (Number(t.amount) || 0));
    }

    return [...totals.entries()]
      .map(([name, value], i) => ({
        name,
        value,
        color: getCategoryChartColor(name, i),
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions, typeFilter]);

  const spendBarTitle = useMemo(() => {
    if (typeFilter === "income") return UI_TEXT.INCOME_BY_CATEGORY;
    if (typeFilter === "expense") return UI_TEXT.SPENDING_BY_CATEGORY;
    if (typeFilter === "transfer") return UI_TEXT.CATEGORY_BREAKDOWN;
    return UI_TEXT.CATEGORY_BREAKDOWN;
  }, [typeFilter]);

  const spendBarTotal = useMemo(() => {
    if (!selectedCategory) {
      return spendSegments.reduce((sum, s) => sum + s.value, 0);
    }
    const match = spendSegments.find((s) => s.name.toLowerCase() === selectedCategory.toLowerCase());
    return match?.value ?? 0;
  }, [selectedCategory, spendSegments]);

  const handleSelectCategory = useCallback(
    (category: string | null) => {
      dispatch(setSelectedCategory(category ?? ""));
      hapticTap();
    },
    [dispatch],
  );

  const handleTypeFilter = useCallback(
    (value: TransactionFilter) => {
      dispatch(setTypeFilter(value));
      dispatch(setSelectedCategory(""));
      hapticTap();
    },
    [dispatch],
  );

  const handleViewType = useCallback(
    (value: ViewType) => {
      dispatch(setViewType(value));
      hapticTap();
    },
    [dispatch],
  );

  const clearAllFilters = useCallback(() => {
    dispatch(setTypeFilter("all"));
    dispatch(setSelectedCategory(""));
    dispatch(setSearchQuery(""));
    setSearchInput("");
  }, [dispatch]);

  const handleLoadOlder = useCallback(() => {
    if (!userId || loadingOlder) return;
    void dispatch(loadOlderTransactions(userId));
  }, [dispatch, loadingOlder, userId]);

  const openEdit = (t: Transaction) => {
    setEditing(t);
    setModalOpen(true);
  };

  const loading = txStatus === "loading" && transactions.length === 0;
  const calMonth = needsOwnCalendarNav ? calendarMonth : selectedMonth;
  const calYear = needsOwnCalendarNav ? calendarYear : selectedYear;

  const typeLabel =
    typeFilter === "all"
      ? null
      : typeFilter === "income"
        ? UI_TEXT.INCOME
        : typeFilter === "expense"
          ? UI_TEXT.EXPENSE
          : typeFilter === "card"
            ? UI_TEXT.CREDIT_CARD
            : UI_TEXT.TRANSFER;

  const hasActiveFilters = Boolean(typeLabel || selectedCategory || isGlobalSearch);

  const filteredNet = useMemo(
    () =>
      rows.reduce((sum, t) => {
        const amt = Math.abs(Number(t.amount) || 0);
        return sum + (t.type === TRANSACTION_TYPES.INCOME ? amt : -amt);
      }, 0),
    [rows],
  );
  const filteredNetLabel = `${filteredNet >= 0 ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL}${CURRENCY_SYMBOL}${formatCurrency(Math.abs(filteredNet))}`;

  return (
    <div className={cn(PAGE_LAYOUT.SCREEN_ROOT_CLASS, "space-y-4 md:space-y-6")}>
      {/* Desktop ledger header */}
      <div className="hidden items-start justify-between gap-4 md:flex">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-brand-deep lg:text-display">
            {UI_TEXT.TRANSACTIONS} {DESIGN_SYSTEM_UI.DESKTOP_LEDGER}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant md:text-base">{UI_TEXT.VIEW_AND_MANAGE_TRANSACTIONS}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodPicker allowRange variant="chip" align="right" />
          <Link
            href={APP_ROUTES.transactionsImport}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-outline-variant/60 bg-card px-4 text-sm font-medium text-brand-deep transition duration-fast ease-standard hover:bg-surface-low"
          >
            <CloudUploadIcon className="h-4 w-4" />
            {UI_TEXT.IMPORT_BANK_STATEMENT}
          </Link>
          <Button size="md" onClick={openAdd} leftIcon={<AddIcon className="h-4 w-4" />}>
            {UI_TEXT.ADD_TRANSACTION}
          </Button>
        </div>
      </div>

      {/* Row 1: List/Calendar toggle · period shift · search */}
      <header className="flex items-center gap-2">
        <MobileShellMenuButton />
        <button
          type="button"
          onClick={() => handleViewType(viewType === VIEW_TYPES.LIST ? VIEW_TYPES.CALENDAR : VIEW_TYPES.LIST)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-low text-brand-deep ring-1 ring-outline-variant/60 transition hover:bg-primary-soft hover:text-primary-main"
          aria-label={
            viewType === VIEW_TYPES.LIST ? VIEW_TYPE_LABELS[VIEW_TYPES.CALENDAR] : VIEW_TYPE_LABELS[VIEW_TYPES.LIST]
          }
        >
          {viewType === VIEW_TYPES.LIST ? (
            <CalendarTodayIcon className="h-5 w-5" />
          ) : (
            <ListAltIcon className="h-5 w-5" />
          )}
        </button>

        <div className="flex min-w-0 flex-1 items-center justify-center">
          {canShiftPeriod ? (
            <PeriodShiftPill
              label={periodLabel}
              canShift={canShiftPeriod}
              onPrev={() => shiftPeriod(-1)}
              onNext={() => shiftPeriod(1)}
              prevLabel={shiftPrevLabel}
              nextLabel={shiftNextLabel}
              className="min-w-0"
            />
          ) : (
            <span className="inline-flex min-h-11 items-center truncate rounded-full border border-outline-variant/60 bg-card px-3 py-2 text-xs font-medium text-on-surface-variant">
              {periodLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-low text-brand-deep ring-1 ring-outline-variant/60 transition hover:bg-primary-soft hover:text-primary-main"
          aria-label={UI_TEXT.SEARCH_LABEL}
          aria-pressed={searchOpen}
        >
          <SearchIcon className="h-5 w-5" />
        </button>
        <AskBudgetyTrigger compact className="md:hidden" />
      </header>

      {searchOpen && (
        <div className="motion-disclosure-in space-y-2">
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
              aria-hidden
            />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  if (searchInput) {
                    setSearchInput("");
                    dispatch(setSearchQuery(""));
                  } else {
                    setSearchOpen(false);
                  }
                }
              }}
              placeholder={UI_TEXT.SEARCH_PLACEHOLDER}
              aria-label={UI_TEXT.SEARCH_LABEL}
              className="min-h-11 w-full rounded-2xl border border-outline-variant/60 bg-card pl-10 pr-10 py-2.5 text-base shadow-sm focus:border-primary-main focus:outline-none focus:ring-2 focus:ring-primary-main/20 md:text-sm"
              autoFocus
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  dispatch(setSearchQuery(""));
                }}
                aria-label={UI_TEXT.CLEAR_SEARCH}
                className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-low hover:text-brand-deep"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          {isGlobalSearch ? (
            <span className="inline-flex min-h-8 items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-main">
              {UI_TEXT.SEARCHING_ALL_TRANSACTIONS}
            </span>
          ) : null}
        </div>
      )}

      {/* Type pills — always visible */}
      <FilterPills
        ariaLabel={UI_TEXT.TRANSACTIONS}
        value={typeFilter}
        onChange={handleTypeFilter}
        options={[
          { value: "all", label: UI_TEXT.ALL, tone: "brand" },
          { value: "income", label: UI_TEXT.INCOME, tone: "income" },
          { value: "expense", label: UI_TEXT.EXPENSE, tone: "expense" },
          { value: "transfer", label: UI_TEXT.TRANSFER, tone: "brand" },
          { value: "card", label: UI_TEXT.CREDIT_CARD, tone: "brand" },
        ]}
      />

      {/* Mobile: collapsible category / active filters; desktop always expanded */}
      <div className="space-y-3">
        <button
          type="button"
          className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-outline-variant/60 bg-card px-3 text-sm font-semibold text-brand-deep md:hidden"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((v) => !v)}
        >
          <span className="inline-flex items-center gap-2">
            <FilterListIcon className="h-4 w-4 text-primary-main" aria-hidden />
            {DESIGN_SYSTEM_UI.FILTERS_TOGGLE}
            {hasActiveFilters ? (
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary-main">
                {[typeLabel, selectedCategory, isGlobalSearch ? UI_TEXT.SEARCH_LABEL : null]
                  .filter(Boolean)
                  .length}
              </span>
            ) : null}
          </span>
          <ExpandMoreIcon
            className={`h-5 w-5 text-on-surface-variant transition-transform duration-fast ease-standard ${filtersOpen ? "rotate-180" : ""}`}
            aria-hidden
          />
          <span className="sr-only">
            {filtersOpen ? DESIGN_SYSTEM_UI.FILTERS_HIDE : DESIGN_SYSTEM_UI.FILTERS_SHOW}
          </span>
        </button>

        <div className={`${filtersOpen ? "block" : "hidden"} space-y-3 md:block`}>
          {hasActiveFilters ? (
            <div className="flex flex-wrap items-center gap-1.5" aria-label={UI_TEXT.ACTIVE_FILTERS_LABEL}>
              {typeLabel ? (
                <span className="inline-flex min-h-11 items-center rounded-full bg-surface-container px-3 py-1 text-xs font-semibold text-brand-deep">
                  {typeLabel}
                </span>
              ) : null}
              {selectedCategory ? (
                <button
                  type="button"
                  onClick={() => handleSelectCategory(null)}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-main"
                >
                  {selectedCategory}
                  <CloseIcon className="h-3 w-3" aria-hidden />
                  <span className="sr-only">{UI_TEXT.CLEAR_FILTER}</span>
                </button>
              ) : null}
              {isGlobalSearch ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    dispatch(setSearchQuery(""));
                  }}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-main"
                >
                  {UI_TEXT.SEARCH_LABEL}
                  <CloseIcon className="h-3 w-3" aria-hidden />
                  <span className="sr-only">{UI_TEXT.CLEAR_SEARCH}</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex min-h-11 items-center text-xs font-semibold text-primary-main underline-offset-2 hover:underline"
              >
                {UI_TEXT.CLEAR_ALL_FILTERS}
              </button>
            </div>
          ) : null}

          <SpendSummaryBar
            total={spendBarTotal}
            segments={spendSegments}
            formatCurrency={formatCurrency}
            title={spendBarTitle}
            selectedCategory={selectedCategory}
            onSelectCategory={handleSelectCategory}
            variant="plain"
          />
        </div>
      </div>

      {/* Mobile import CTA */}
      <div className="flex flex-wrap gap-2 md:hidden">
        <Link
          href={APP_ROUTES.transactionsImport}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-primary-soft bg-card px-3 text-sm font-medium text-brand-deep"
        >
          <CloudUploadIcon className="h-4 w-4" />
          {UI_TEXT.IMPORT_BANK_STATEMENT}
        </Link>
        <Button size="md" onClick={openAdd}>
          {UI_TEXT.ADD_TRANSACTION}
        </Button>
      </div>

      {/* Large-phone summary strip (Pro Max widths); desktop strip from md */}
      <div className="hidden flex-col gap-2 phone-lg:flex md:hidden">
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            label={UI_TEXT.TOTAL_SPEND}
            value={`${CURRENCY_SYMBOL}${formatCurrency(totalExpense)}`}
            tone="expense"
            icon={<TrendingUpIcon className="h-5 w-5" />}
          />
          <StatCard
            label={UI_TEXT.TOTAL_INCOME_LABEL}
            value={`${CURRENCY_SYMBOL}${formatCurrency(totalIncome)}`}
            tone="income"
            icon={<TrendingUpIcon className="h-5 w-5" />}
          />
        </div>
        <p
          role="status"
          className="text-center text-xs font-medium tabular-nums text-on-surface-variant"
        >
          {DESIGN_SYSTEM_UI.FILTERED_SUMMARY.replace("{count}", String(rows.length)).replace(
            "{net}",
            filteredNetLabel,
          )}
        </p>
      </div>

      <div className="hidden gap-4 md:grid md:grid-cols-3">
        <StatCard
          label={`${UI_TEXT.TOTAL_SPEND}`}
          value={`${CURRENCY_SYMBOL}${formatCurrency(totalExpense)}`}
          tone="expense"
          icon={<TrendingUpIcon className="h-5 w-5" />}
        />
        <StatCard
          label={UI_TEXT.TOTAL_INCOME_LABEL}
          value={`${CURRENCY_SYMBOL}${formatCurrency(totalIncome)}`}
          tone="income"
          icon={<TrendingUpIcon className="h-5 w-5" />}
        />
        <StatCard
          label={UI_TEXT.TRANSACTION_S}
          value={rows.length}
          tone="brand"
          icon={<ReceiptLongIcon className="h-5 w-5" />}
          hint={isGlobalSearch ? UI_TEXT.SEARCHING_ALL_TRANSACTIONS : UI_TEXT.THIS_PERIOD}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner label={UI_TEXT.LOADING} />
        </div>
      ) : viewType === VIEW_TYPES.CALENDAR ? (
        <TransactionCalendar
          transactions={rows}
          month={calMonth}
          year={calYear}
          onSelect={openEdit}
          showMonthNav={needsOwnCalendarNav}
          onMonthChange={(m, y) => {
            setCalendarMonth(m);
            setCalendarYear(y);
          }}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<ReceiptLongIcon className="h-6 w-6" />}
          title={
            transactions.length > 0
              ? UI_TEXT.NO_MATCHING_TRANSACTIONS_TITLE.replace("{period}", periodLabel)
              : UI_TEXT.NO_TRANSACTIONS
          }
          description={
            transactions.length > 0
              ? UI_TEXT.NO_MATCHING_TRANSACTIONS_HINT
              : UI_TEXT.VIEW_AND_MANAGE_TRANSACTIONS
          }
          action={
            transactions.length > 0 ? (
              <Button onClick={clearAllFilters}>{UI_TEXT.CLEAR_ALL_FILTERS}</Button>
            ) : (
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={openAdd}>{UI_TEXT.ADD_TRANSACTION}</Button>
                <Link
                  href={APP_ROUTES.transactionsImport}
                  className="inline-flex h-11 items-center rounded-lg border border-outline-variant/60 bg-card px-4 text-sm font-medium text-brand-deep"
                >
                  {UI_TEXT.IMPORT_BANK_STATEMENT}
                </Link>
              </div>
            )
          }
        />
      ) : (
        <>
          {/* Mobile: grouped list */}
          <div className="space-y-6 md:hidden">
            {groups.map(([day, list]) => {
              const header = formatGroupHeader(day);
              return (
                <TransactionGroup
                  key={day}
                  dayNumber={header.dayNumber}
                  dateLabel={header.label}
                  transactions={list}
                  formatCurrency={formatCurrency}
                  onSelect={openEdit}
                />
              );
            })}
          </div>

          {/* Desktop: TanStack ledger table + density & live summary bar */}
          <div className="hidden space-y-2.5 md:block">
            <div className="flex items-center justify-between gap-3">
              <p
                role="status"
                aria-live="polite"
                className="text-xs font-medium tabular-nums text-on-surface-variant"
              >
                {DESIGN_SYSTEM_UI.FILTERED_SUMMARY.replace("{count}", String(rows.length)).replace(
                  "{net}",
                  filteredNetLabel,
                )}
              </p>
              <div
                role="radiogroup"
                aria-label={DESIGN_SYSTEM_UI.DENSITY_LABEL}
                className="inline-flex items-center rounded-lg border border-outline-variant/60 bg-surface-low p-0.5 text-xs"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={compactTable}
                  onClick={() => setCompactTable(true)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors duration-fast ease-standard ${
                    compactTable
                      ? "bg-card text-brand-deep shadow-card"
                      : "text-on-surface-variant hover:text-brand-deep"
                  }`}
                >
                  {DESIGN_SYSTEM_UI.DENSITY_COMPACT_LABEL}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!compactTable}
                  onClick={() => setCompactTable(false)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors duration-fast ease-standard ${
                    !compactTable
                      ? "bg-card text-brand-deep shadow-card"
                      : "text-on-surface-variant hover:text-brand-deep"
                  }`}
                >
                  {DESIGN_SYSTEM_UI.DENSITY_COMFORTABLE_LABEL}
                </button>
              </div>
            </div>
            <TransactionsDataTable rows={rows} compact={compactTable} onRowClick={openEdit} />
          </div>

          {hasMoreTransactions && (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingOlder || !userId}
                onClick={handleLoadOlder}
              >
                {loadingOlder ? UI_TEXT.LOADING_OLDER_TRANSACTIONS : UI_TEXT.LOAD_OLDER_TRANSACTIONS}
              </Button>
            </div>
          )}
        </>
      )}

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        transaction={editing}
      />
    </div>
  );
}

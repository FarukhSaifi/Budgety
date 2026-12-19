"use client";

import { startTransition, useCallback, useEffect, useMemo, useState, type ChangeEvent, type KeyboardEvent } from "react";

import Box from "@mui/material/Box";
import { useRouter } from "next/navigation";

import {
  CURRENCY_SYMBOL,
  DESIGN_SYSTEM_UI,
  RESPONSIVE,
  TRANSACTION_TYPES,
  UI_MOTION,
  UI_TEXT,
  VIEW_TYPES,
} from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { StatCard } from "@common";

import { Button } from "@ui";
import {
  Chip,
  DesktopOnly,
  DsGrid,
  DsGridItem,
  MobileOnly,
  PageShell,
  Section,
  Skeleton,
  Stack,
  SurfaceCard,
  Text,
} from "@ui";

import { IconButton } from "@ui/icons";

import { DuplicateCleanupBanner } from "@components/features/transactions/DuplicateCleanupBanner";
import { TransactionsDataTable } from "@components/features/transactions/TransactionsDataTable";
import {
  AddIcon,
  CloseIcon,
  CloudUploadIcon,
  ExpandMoreIcon,
  FilterListIcon,
  ReceiptLongIcon,
  SearchIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "@components/icons";
import { SpendSummaryBar, TransactionGroup } from "@components/mobile";
import { useAddTransaction } from "@components/shell/AddTransactionProvider";

import { periodNeedsCalendarMonthNav, useBudgetCalculations } from "@hooks/useBudgetCalculations";
import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { formatForDisplay } from "@hooks/useDateFormatter";
import { useUiPeriod } from "@hooks/useUiPeriod";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { loadOlderTransactions } from "@store/slices/transactionsSlice";
import { setSearchQuery, setSelectedCategory, setTypeFilter, setViewType } from "@store/slices/uiSlice";
import { canonicalCategoryName } from "@utils/categoryNormalize";
import { cn } from "@utils/cn";
import { getCategoryChartColor } from "@utils/colorUtils";
import { compareByDateThenCreatedAt } from "@utils/dateUtils";
import { hapticTap } from "@utils/feedback";
import { filterByTransactionType } from "@utils/transactionFilters";

import type { Transaction, TransactionFilter, ViewType } from "@/types";

import { TransactionCalendar } from "./TransactionCalendar";
import { TransactionModal } from "./TransactionModal";
import { TransactionsScreenToolbar } from "./TransactionsScreenToolbar";
import { TransactionsTypeFilterTabs } from "./TransactionsTypeFilterTabs";

function groupByDate(rows: Transaction[]) {
  const map = new Map<string, Transaction[]>();
  rows.forEach((t) => {
    const key = (t.date || "").slice(0, 10) || "unknown";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  });
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
}

/** Stitch mobile group header: day numeral + weekday + canonical display date */
function formatGroupHeader(isoDay: string): { dayNumber: string; label: string } {
  const d = new Date(isoDay);
  if (Number.isNaN(d.getTime())) return { dayNumber: "", label: isoDay };
  const weekday = d.toLocaleDateString("en-GB", { weekday: "short" });
  return {
    dayNumber: String(d.getDate()).padStart(2, "0"),
    label: `${weekday}, ${formatForDisplay(isoDay)}`,
  };
}

function TransactionsLoadingSkeleton() {
  return (
    <Stack spacing={{ xs: 2, md: 2.5 }} fullWidth>
      <DsGrid>
        {[0, 1, 2].map((i) => (
          <DsGridItem key={i} size={{ xs: 12, sm: 6, md: 4 }} className="min-w-0">
            <div className="h-full min-h-[7.5rem] rounded-card border border-outline-variant/60 bg-card p-4 shadow-card md:p-5">
              <Stack spacing={1.5} fullWidth>
                <Skeleton className="!h-4 !w-1/3" variant="text" />
                <Skeleton className="!h-9 !w-2/3" variant="text" />
              </Stack>
            </div>
          </DsGridItem>
        ))}
      </DsGrid>
      <SurfaceCard disableContentPadding interactive={false}>
        <Stack spacing={1.25} className="p-3 sm:p-4">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="!h-11 !w-full" variant="rounded" />
          ))}
        </Stack>
      </SurfaceCard>
    </Stack>
  );
}

export function TransactionsScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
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

  const spendSegments = useMemo(() => {
    const pool = filterByTransactionType(filteredTransactions, typeFilter);

    const totals = new Map<string, number>();
    for (const t of pool) {
      const name = canonicalCategoryName(
        t.type === TRANSACTION_TYPES.INCOME ? "income" : "expense",
        t.category,
      );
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

  const loading = (txStatus === "idle" || txStatus === "loading") && transactions.length === 0;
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
  const filteredSummaryText = DESIGN_SYSTEM_UI.FILTERED_SUMMARY.replace(
    "{count}",
    String(rows.length),
  ).replace("{net}", filteredNetLabel);

  const summarySectionEyebrow = (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      spacing={2}
      className="min-w-0 w-full gap-2"
    >
      <Text variant="caption" color="muted" className="min-w-0 flex-1 truncate text-sm leading-snug">
        {periodLabel}
      </Text>
      <Text
        variant="amount"
        role="status"
        color="muted"
        className="shrink-0 whitespace-nowrap !text-xs sm:!text-sm"
      >
        {filteredSummaryText}
      </Text>
    </Stack>
  );

  const periodHint = isGlobalSearch ? UI_TEXT.SEARCHING_ALL_TRANSACTIONS : UI_TEXT.THIS_PERIOD;

  const toggleListCalendar = () =>
    handleViewType(viewType === VIEW_TYPES.LIST ? VIEW_TYPES.CALENDAR : VIEW_TYPES.LIST);

  return (
    <PageShell>
      <TransactionsScreenToolbar
        canShiftPeriod={canShiftPeriod}
        periodLabel={periodLabel}
        onShiftPeriod={shiftPeriod}
        shiftPrevLabel={shiftPrevLabel}
        shiftNextLabel={shiftNextLabel}
        viewType={viewType}
        onToggleListCalendar={toggleListCalendar}
        searchOpen={searchOpen}
        onToggleSearch={() => setSearchOpen((v) => !v)}
        onAddTransaction={openAdd}
      />

      <Section enter enterDelay={1}>
        <MobileOnly>
          <Text variant="title" component="h1" id="transactions-filters-heading">
            {UI_TEXT.TRANSACTIONS}
          </Text>
        </MobileOnly>
        <Stack spacing={{ xs: 2, md: 2.5 }} fullWidth>
          {searchOpen ? (
            <Stack spacing={1} className="motion-disclosure-in" fullWidth>
              <Box className="relative">
                <SearchIcon
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
                  aria-hidden
                />
                <Box
                  component="input"
                  value={searchInput}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchInput(e.target.value)}
                  onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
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
                  className={cn(
                    "min-h-11 w-full rounded-2xl border border-outline-variant/60 bg-card pl-10 pr-10 py-2.5 text-base shadow-sm",
                    "focus:border-primary-main focus:outline-none focus:ring-2 focus:ring-primary-main/20 md:text-sm",
                  )}
                  autoFocus
                />
                {searchInput ? (
                  <IconButton
                    type="button"
                    touchTarget={false}
                    onClick={() => {
                      setSearchInput("");
                      dispatch(setSearchQuery(""));
                    }}
                    aria-label={UI_TEXT.CLEAR_SEARCH}
                    className="absolute right-1 top-1/2 h-9 w-9 -translate-y-1/2 text-on-surface-variant hover:bg-surface-low"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </IconButton>
                ) : null}
              </Box>
              {isGlobalSearch ? (
                <Chip as="span" tone="brand" size="md">
                  {UI_TEXT.SEARCHING_ALL_TRANSACTIONS}
                </Chip>
              ) : null}
            </Stack>
          ) : null}

          <TransactionsTypeFilterTabs value={typeFilter} onChange={handleTypeFilter} />

          <MobileOnly>
            <SurfaceCard dense interactive={false} disableContentPadding className="overflow-hidden">
              <button
                type="button"
                className={cn(
                  "flex min-h-11 w-full items-center justify-between gap-2 px-3 text-sm font-semibold text-brand-deep",
                  RESPONSIVE.TOUCH_TARGET_CLASS,
                )}
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((v) => !v)}
              >
                <span className="inline-flex items-center gap-2">
                  <FilterListIcon className="h-4 w-4 text-primary-main" aria-hidden />
                  {DESIGN_SYSTEM_UI.FILTERS_TOGGLE}
                  {hasActiveFilters ? (
                    <Chip as="span" size="sm" tone="brand">
                      {[typeLabel, selectedCategory, isGlobalSearch ? UI_TEXT.SEARCH_LABEL : null]
                        .filter(Boolean)
                        .length}
                    </Chip>
                  ) : null}
                </span>
                <ExpandMoreIcon
                  className={cn(
                    "h-5 w-5 text-on-surface-variant transition-transform duration-fast ease-standard",
                    filtersOpen && "rotate-180",
                  )}
                  aria-hidden
                />
                <span className="sr-only">
                  {filtersOpen ? DESIGN_SYSTEM_UI.FILTERS_HIDE : DESIGN_SYSTEM_UI.FILTERS_SHOW}
                </span>
              </button>
            </SurfaceCard>
          </MobileOnly>

          <Box className={cn(filtersOpen ? "block" : "hidden", "md:block")}>
            <Stack spacing={2} fullWidth>
              {hasActiveFilters ? (
                <Stack
                  direction="row"
                  spacing={1}
                  flexWrap="wrap"
                  className="gap-y-1"
                  aria-label={UI_TEXT.ACTIVE_FILTERS_LABEL}
                >
                  {typeLabel ? (
                    <Chip as="span" size="md" tone="neutral" className="min-h-11">
                      {typeLabel}
                    </Chip>
                  ) : null}
                  {selectedCategory ? (
                    <Chip
                      size="md"
                      tone="brand"
                      className="min-h-11"
                      onClick={() => handleSelectCategory(null)}
                      leftIcon={<CloseIcon className="h-3 w-3" aria-hidden />}
                    >
                      {selectedCategory}
                      <span className="sr-only">{UI_TEXT.CLEAR_FILTER}</span>
                    </Chip>
                  ) : null}
                  {isGlobalSearch ? (
                    <Chip
                      size="md"
                      tone="brand"
                      className="min-h-11"
                      onClick={() => {
                        setSearchInput("");
                        dispatch(setSearchQuery(""));
                      }}
                      leftIcon={<CloseIcon className="h-3 w-3" aria-hidden />}
                    >
                      {UI_TEXT.SEARCH_LABEL}
                      <span className="sr-only">{UI_TEXT.CLEAR_SEARCH}</span>
                    </Chip>
                  ) : null}
                  <Button type="button" variant="ghost" size="sm" onClick={clearAllFilters}>
                    {UI_TEXT.CLEAR_ALL_FILTERS}
                  </Button>
                </Stack>
              ) : null}

              <SurfaceCard dense interactive enter enterDelay={1}>
                <SpendSummaryBar
                  total={spendBarTotal}
                  segments={spendSegments}
                  formatCurrency={formatCurrency}
                  title={spendBarTitle}
                  selectedCategory={selectedCategory}
                  onSelectCategory={handleSelectCategory}
                  variant="plain"
                />
              </SurfaceCard>
            </Stack>
          </Box>

          <MobileOnly>
            <Stack direction="row" spacing={1} flexWrap="wrap" className="gap-y-2">
              <Button
                size="md"
                variant="outline"
                onClick={() => router.push(APP_ROUTES.transactionsImport)}
                leftIcon={<CloudUploadIcon className="h-4 w-4" />}
              >
                {UI_TEXT.IMPORT_BANK_STATEMENT}
              </Button>
              <Button size="md" onClick={openAdd} leftIcon={<AddIcon className="h-4 w-4" />}>
                {UI_TEXT.ADD_TRANSACTION}
              </Button>
            </Stack>
          </MobileOnly>
        </Stack>
      </Section>

      <Section
        eyebrow={summarySectionEyebrow}
        title={DESIGN_SYSTEM_UI.SUMMARY_STRIP}
        enter
        enterDelay={2}
        titleId="transactions-summary-heading"
      >
        <DsGrid className="w-full">
          <DsGridItem size={{ xs: 12, sm: 6, md: 4 }} className="min-w-0">
            <StatCard
              className="h-full w-full min-w-0"
              label={UI_TEXT.TOTAL_SPEND}
              value={`${CURRENCY_SYMBOL}${formatCurrency(totalExpense)}`}
              tone="expense"
              icon={<TrendingDownIcon className="h-5 w-5" aria-hidden />}
            />
          </DsGridItem>
          <DsGridItem size={{ xs: 12, sm: 6, md: 4 }} className="min-w-0">
            <StatCard
              className="h-full w-full min-w-0"
              label={UI_TEXT.TOTAL_INCOME_LABEL}
              value={`${CURRENCY_SYMBOL}${formatCurrency(totalIncome)}`}
              tone="income"
              icon={<TrendingUpIcon className="h-5 w-5" aria-hidden />}
            />
          </DsGridItem>
          <DsGridItem size={{ xs: 12, md: 4 }} className="min-w-0">
            <StatCard
              className="h-full w-full min-w-0"
              label={UI_TEXT.TRANSACTION_S}
              value={rows.length}
              tone="brand"
              icon={<ReceiptLongIcon className="h-5 w-5" aria-hidden />}
              hint={periodHint}
            />
          </DsGridItem>
        </DsGrid>
      </Section>

      <DuplicateCleanupBanner userId={userId} ledgerSize={transactions.length} />

      {loading ? (
        <TransactionsLoadingSkeleton />
      ) : viewType === VIEW_TYPES.CALENDAR ? (
        <SurfaceCard enter enterDelay={2} interactive dense>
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
        </SurfaceCard>
      ) : rows.length === 0 ? (
        <SurfaceCard
          enter
          enterDelay={2}
          interactive={false}
          className="!border-dashed !bg-card/80"
          aria-label={UI_TEXT.NO_TRANSACTIONS}
        >
          <Stack spacing={2} alignItems="center" className="py-8 text-center">
            <Box className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary-main">
              <ReceiptLongIcon className="h-6 w-6" aria-hidden />
            </Box>
            <Text variant="title">
              {transactions.length > 0
                ? UI_TEXT.NO_MATCHING_TRANSACTIONS_TITLE.replace("{period}", periodLabel)
                : UI_TEXT.NO_TRANSACTIONS}
            </Text>
            <Text variant="caption" className="max-w-md">
              {transactions.length > 0
                ? UI_TEXT.NO_MATCHING_TRANSACTIONS_HINT
                : UI_TEXT.VIEW_AND_MANAGE_TRANSACTIONS}
            </Text>
            {transactions.length > 0 ? (
              <Button onClick={clearAllFilters}>{UI_TEXT.CLEAR_ALL_FILTERS}</Button>
            ) : (
              <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="center">
                <Button onClick={openAdd}>{UI_TEXT.ADD_TRANSACTION}</Button>
                <Button variant="outline" onClick={() => router.push(APP_ROUTES.transactionsImport)}>
                  {UI_TEXT.IMPORT_BANK_STATEMENT}
                </Button>
              </Stack>
            )}
          </Stack>
        </SurfaceCard>
      ) : (
        <Stack spacing={2} fullWidth>
          <MobileOnly>
            <Stack spacing={6} fullWidth>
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
            </Stack>
          </MobileOnly>

          <DesktopOnly>
            <Stack spacing={1.5} fullWidth>
              <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={2} fullWidth>
                <Stack
                  direction="row"
                  spacing={0.5}
                  role="radiogroup"
                  aria-label={DESIGN_SYSTEM_UI.DENSITY_LABEL}
                  className="rounded-lg border border-outline-variant/60 bg-surface-low p-0.5"
                >
                  <Chip
                    role="radio"
                    aria-checked={compactTable}
                    selected={compactTable}
                    size="md"
                    tone="neutral"
                    onClick={() => setCompactTable(true)}
                  >
                    {DESIGN_SYSTEM_UI.DENSITY_COMPACT_LABEL}
                  </Chip>
                  <Chip
                    role="radio"
                    aria-checked={!compactTable}
                    selected={!compactTable}
                    size="md"
                    tone="neutral"
                    onClick={() => setCompactTable(false)}
                  >
                    {DESIGN_SYSTEM_UI.DENSITY_COMFORTABLE_LABEL}
                  </Chip>
                </Stack>
              </Stack>
              <SurfaceCard disableContentPadding enter enterDelay={2} interactive={false}>
                <TransactionsDataTable rows={rows} compact={compactTable} bare onRowClick={openEdit} />
              </SurfaceCard>
            </Stack>
          </DesktopOnly>

          {hasMoreTransactions ? (
            <Box className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingOlder || !userId}
                onClick={handleLoadOlder}
              >
                {loadingOlder ? UI_TEXT.LOADING_OLDER_TRANSACTIONS : UI_TEXT.LOAD_OLDER_TRANSACTIONS}
              </Button>
            </Box>
          ) : null}
        </Stack>
      )}

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        transaction={editing}
      />
    </PageShell>
  );
}
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useSearchParams } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  CHART_CONFIG,
  CURRENCY_SYMBOL,
  DESIGN_SYSTEM_UI,
  DATE_CONSTANTS,
  DEFAULT_VALUES,
  DISPLAY_LIMITS,
  DS_SPACING,
  MONTHS,
  PERCENTAGE_THRESHOLDS,
  SHELL_LAYOUT,
  TRANSACTION_TYPES,
  UI_TEXT,
  VIEW_PERIODS,
} from "@constants";

import { PeriodShiftPill } from "@common";


import {
  Chip,
  DsGrid,
  DsGridItem,
  Button,
  EmptyState,
  MobileOnly,
  PageShell,
  ProgressBar,
  Section,
  SegmentedTabs,
  SkeletonBlock,
  Stack,
  SurfaceCard,
  Text,
} from "@ui";

import { DashboardWidget } from "@components/features/dashboard/DashboardWidget";
import { TransactionPanelList } from "@components/features/transactions/TransactionPanelList";
import {
  AccountBalanceWalletIcon,
  AddIcon,
  ArrowDownwardIcon,
  ArrowUpwardIcon,
  CheckCircleIcon,
  FilterListIcon,
  HealthAndSafetyIcon,
  HelpOutlineIcon,
  LightbulbIcon,
  SavingsIcon,
  ShoppingCartIcon,
  ShowChartIcon,
  TrendingUpIcon,
  WarningIcon,
} from "@components/icons";
import {
  AlertBanner,
  BudgetItemCard,
  DonutChartCard,
  FilterPills,
} from "@components/mobile";
import { AnalyticsDesktopPageHeader } from "@components/screens/analytics/AnalyticsDesktopPageHeader";
import { daysElapsedInMonth, formatDelta } from "@components/screens/analytics/analyticsHelpers";
import {
  AnalyticsBoardSection,
  AnalyticsChartWidget,
  AnalyticsMetricCard,
} from "@components/screens/analytics/analyticsLayoutPrimitives";
import { AnalyticsMobilePageHeader } from "@components/screens/analytics/AnalyticsMobilePageHeader";
import { ReportsInsightsPanel } from "@components/screens/analytics/ReportsInsightsPanel";
import { BudgetModal } from "@components/screens/budgets/BudgetModal";
import { PeriodPicker } from "@components/shell/PeriodPicker";

import { useAppNavigation } from "@hooks/useAppNavigation";
import { useBudgetCalculations } from "@hooks/useBudgetCalculations";
import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useNavigateToCategoryTransactions } from "@hooks/useNavigateToCategoryTransactions";
import { useUiPeriod } from "@hooks/useUiPeriod";
import { useAppSelector } from "@store/hooks";
import { buildCashFlowForecast, DEFAULT_FORECAST_MONTHS_AHEAD, projectCashByDate } from "@utils/cashFlowForecast";
import { cn } from "@utils/cn";
import { buildGroupedCategoryChartSlices, getCategoryChartColor } from "@utils/colorUtils";
import { compareByDateThenCreatedAt } from "@utils/dateUtils";
import { exportChartData, exportTaxAuditReport } from "@utils/exportUtils";
import { buildRollingMonthTrend } from "@utils/periodFilter";
import { percentChange } from "@utils/transactionFilters";

import { chartAxisTickStyle } from "@/lib/chartTypography";
import { CHART_THEME_COLORS } from "@/lib/theme";
import type { AnalyticsTab, Budget, ViewPeriod } from "@/types";

const BUDGET_LIMIT_COLOR = CHART_THEME_COLORS.PRIMARY_SOFT;
const ACTUAL_SPENT_COLOR = CHART_THEME_COLORS.PRIMARY_CONTAINER;
const OVER_BUDGET_COLOR = "#BA1A1A";

type CriticalAlert = {
  id: string;
  title: string;
  message: string;
  tone: "danger" | "success" | "warning";
};

export function AnalyticsScreen() {
  const navigateToTab = useAppNavigation();
  const searchParams = useSearchParams();
  const transactions = useAppSelector((s) => s.transactions.items);
  const txStatus = useAppSelector((s) => s.transactions.status);
  const budgets = useAppSelector((s) => s.budgets.items);
  const goals = useAppSelector((s) => s.goals.items);
  const bills = useAppSelector((s) => s.bills.items);
  const recurring = useAppSelector((s) => s.recurring.items);
  const { viewPeriod, selectedMonth, selectedYear } = useAppSelector((s) => s.ui);
  const { formatCurrency, formatCurrencyForChart, formatCompactCurrency } = useCurrencyFormatter();

  const initialTab = (searchParams.get("tab") as AnalyticsTab | null) ?? "overview";
  const [tab, setTab] = useState<AnalyticsTab>(
    initialTab === "income" || initialTab === "outcome" || initialTab === "budget" || initialTab === "reports"
      ? initialTab
      : "overview",
  );
  const [search, setSearch] = useState("");
  const [incomeCategory, setIncomeCategory] = useState("all");
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [budgetSortDesc, setBudgetSortDesc] = useState(true);

  useEffect(() => {
    const param = searchParams.get("tab") as AnalyticsTab | null;
    if (
      param === "overview" ||
      param === "income" ||
      param === "outcome" ||
      param === "budget" ||
      param === "reports"
    ) {
      setTab(param);
    }
  }, [searchParams]);

  const current = useBudgetCalculations(transactions, viewPeriod, selectedMonth, selectedYear);

  const {
    previousPeriod,
    setPeriod,
    periodLabel,
    canShiftPeriod,
    shiftPeriod,
    shiftPrevLabel,
    shiftNextLabel,
  } = useUiPeriod();
  const navigateToCategory = useNavigateToCategoryTransactions();

  const handleTrendMonthKey = useCallback(
    (key: string) => {
      const [yearPart, monthPart] = key.split("-");
      const year = Number(yearPart);
      const month = Number(monthPart);
      if (!year || !month) return;
      setPeriod({
        viewPeriod: VIEW_PERIODS.MONTHLY as ViewPeriod,
        selectedMonth: month,
        selectedYear: year,
      });
    },
    [setPeriod],
  );
  const previous = useBudgetCalculations(
    transactions,
    previousPeriod.viewPeriod,
    previousPeriod.selectedMonth,
    previousPeriod.selectedYear,
  );

  const searchLower = search.trim().toLowerCase();

  const budgetLimit = useMemo(
    () => budgets.filter((b) => b.period === "monthly").reduce((sum, b) => sum + (b.limitAmount || 0), 0),
    [budgets],
  );

  const netSavings = current.balance;
  const prevNetSavings = previous.balance;
  const netDelta = percentChange(netSavings, prevNetSavings);
  const spendDelta = percentChange(current.totalExpense, previous.totalExpense);
  const incomeDelta = percentChange(current.totalIncome, previous.totalIncome);

  /** All-time running balance for cash-flow outlook. */
  const currentBalance = useMemo(() => {
    const allIncome = transactions
      .filter((t) => t.type === TRANSACTION_TYPES.INCOME)
      .reduce((sum, t) => sum + (t.amount || DEFAULT_VALUES.AMOUNT), DEFAULT_VALUES.BALANCE);
    const allExpense = transactions
      .filter((t) => t.type === TRANSACTION_TYPES.EXPENSE)
      .reduce((sum, t) => sum + (t.amount || DEFAULT_VALUES.AMOUNT), DEFAULT_VALUES.BALANCE);
    return allIncome - allExpense;
  }, [transactions]);

  const savingsRate = current.totalIncome > 0 ? (netSavings / current.totalIncome) * PERCENTAGE_THRESHOLDS.MAX : null;

  const avgDailySpend = useMemo(() => {
    const days = daysElapsedInMonth(selectedMonth, selectedYear);
    return current.totalExpense / days;
  }, [current.totalExpense, selectedMonth, selectedYear]);

  const spendOfIncome =
    current.totalIncome > 0 ? (current.totalExpense / current.totalIncome) * PERCENTAGE_THRESHOLDS.MAX : null;

  const largestTransactions = useMemo(() => {
    return [...current.filteredTransactions]
      .sort((a, b) => (b.amount || 0) - (a.amount || 0))
      .slice(0, DISPLAY_LIMITS.LARGEST_TRANSACTIONS);
  }, [current.filteredTransactions]);

  const budgetHealthPct = useMemo(() => {
    if (budgetLimit <= 0) return PERCENTAGE_THRESHOLDS.MAX;
    const remaining = ((budgetLimit - current.totalExpense) / budgetLimit) * PERCENTAGE_THRESHOLDS.MAX;
    return Math.round(Math.max(PERCENTAGE_THRESHOLDS.MIN, Math.min(PERCENTAGE_THRESHOLDS.MAX, remaining)));
  }, [budgetLimit, current.totalExpense]);

  const budgetHealthStatus = useMemo(() => {
    if (budgetLimit <= 0) return UI_TEXT.ON_TRACK;
    const used = (current.totalExpense / budgetLimit) * PERCENTAGE_THRESHOLDS.MAX;
    if (used >= PERCENTAGE_THRESHOLDS.MAX) return UI_TEXT.AT_RISK;
    if (used >= PERCENTAGE_THRESHOLDS.WARNING) return UI_TEXT.WATCH;
    return UI_TEXT.ON_TRACK;
  }, [budgetLimit, current.totalExpense]);

  const monthlyTrend = useMemo(() => {
    return buildRollingMonthTrend(transactions, selectedMonth, selectedYear, DISPLAY_LIMITS.TREND_MONTHS).map(
      ({ key, label, Income, Expense }) => ({
        key,
        label,
        income: Income,
        expense: Expense,
        net: Income - Expense,
      }),
    );
  }, [transactions, selectedMonth, selectedYear]);

  const incomeExpenseTrend = useMemo(
    () => monthlyTrend.map(({ label, income, expense }) => ({ label, income, expense })),
    [monthlyTrend],
  );

  const incomeTrend = useMemo(() => monthlyTrend.map(({ label, income }) => ({ label, income })), [monthlyTrend]);

  const expenseTrend = useMemo(
    () => monthlyTrend.map(({ key, label, expense }) => ({ key, label, expense })),
    [monthlyTrend],
  );

  const highlightMonthLabel = MONTHS[selectedMonth - 1]?.slice(0, 3) ?? "";

  const expenseForecast = useMemo(() => {
    const history = monthlyTrend.map((m) => ({
      label: m.label,
      expense: m.expense,
      projected: false as boolean,
    }));
    const withSpend = monthlyTrend.filter((m) => m.expense > 0);
    const avg = withSpend.length > 0 ? withSpend.reduce((s, m) => s + m.expense, 0) / withSpend.length : 0;
    const nextMonthIndex = (new Date().getMonth() + 1) % 12;
    history.push({
      label: MONTHS[nextMonthIndex].slice(0, 3),
      expense: Math.round(avg),
      projected: true,
    });
    return history;
  }, [monthlyTrend]);

  const cashFlowForecast = useMemo(
    () => buildCashFlowForecast(transactions, 6, DEFAULT_FORECAST_MONTHS_AHEAD),
    [transactions],
  );

  const nearTermCash = useMemo(
    () =>
      projectCashByDate({
        currentBalance,
        bills,
        recurring,
        daysAhead: DISPLAY_LIMITS.CASH_FLOW_NEAR_TERM_DAYS,
      }),
    [bills, currentBalance, recurring],
  );

  const eoyForecast = useMemo(() => {
    const withData = monthlyTrend.filter((m) => m.income > 0 || m.expense > 0);
    const avgNet = withData.length > 0 ? withData.reduce((s, m) => s + m.net, 0) / withData.length : netSavings;
    const remainingMonths = Math.max(0, DATE_CONSTANTS.MONTHS_PER_YEAR - selectedMonth);
    const ytdNet = monthlyTrend
      .filter((m) => {
        const [y] = m.key.split("-").map(Number);
        return y === selectedYear;
      })
      .reduce((s, m) => s + m.net, 0);
    const ytdFallback = ytdNet !== 0 ? ytdNet : netSavings;
    return ytdFallback + avgNet * remainingMonths;
  }, [monthlyTrend, netSavings, selectedMonth, selectedYear]);

  const insight = useMemo(() => {
    const recent = monthlyTrend.slice(-3).filter((m) => m.expense > 0);
    const prior = monthlyTrend.slice(-6, -3).filter((m) => m.expense > 0);
    if (recent.length === 0) {
      return "Add a few months of spending to unlock a pace-based forecast insight.";
    }
    const recentAvg = recent.reduce((s, m) => s + m.expense, 0) / recent.length;
    if (prior.length === 0) {
      return `Based on recent months, average spend is about ${CURRENCY_SYMBOL}${formatCurrency(recentAvg)}. Next month is estimated near that pace.`;
    }
    const priorAvg = prior.reduce((s, m) => s + m.expense, 0) / prior.length;
    const change = percentChange(recentAvg, priorAvg);
    if (change == null) {
      return `Spending has been steady near ${CURRENCY_SYMBOL}${formatCurrency(recentAvg)} per month.`;
    }
    const abs = Math.abs(change).toFixed(0);
    if (change < -3) {
      return `Spending is trending about ${abs}% lower than the prior period. Next month may stay near ${CURRENCY_SYMBOL}${formatCurrency(recentAvg)} if the pace continues.`;
    }
    if (change > 3) {
      return `Spending is trending about ${abs}% higher than the prior period. Next month may approach ${CURRENCY_SYMBOL}${formatCurrency(recentAvg)} at the current pace.`;
    }
    return `Spending looks stable versus recent months (about ${CURRENCY_SYMBOL}${formatCurrency(recentAvg)}). Small category shifts can still move the forecast.`;
  }, [monthlyTrend, formatCurrency]);

  const budgetVsActual = useMemo(() => {
    let rows = budgets
      .filter((b) => b.period === "monthly")
      .map((b) => {
        const actual = current.spendingByCategory[b.category] ?? 0;
        const budget = b.limitAmount || 0;
        return {
          category: b.category,
          budget,
          actual,
          over: budget > 0 && actual > budget,
        };
      })
      .sort((a, b) => b.actual - a.actual)
      .slice(0, DISPLAY_LIMITS.TOP_CATEGORIES);
    if (searchLower) {
      rows = rows.filter((r) => r.category.toLowerCase().includes(searchLower));
    }
    return rows;
  }, [budgets, current.spendingByCategory, searchLower]);

  const budgetsForList = useMemo(() => {
    const filtered = budgets.filter(
      (b) => !searchLower || b.category.toLowerCase().includes(searchLower),
    );
    return [...filtered].sort((a, b) => {
      const pctA = (current.spendingByCategory[a.category] ?? 0) / (a.limitAmount || 1);
      const pctB = (current.spendingByCategory[b.category] ?? 0) / (b.limitAmount || 1);
      return budgetSortDesc ? pctB - pctA : pctA - pctB;
    });
  }, [budgets, searchLower, current.spendingByCategory, budgetSortDesc]);

  const spendSlices = useMemo(() => {
    const grouped = buildGroupedCategoryChartSlices(current.spendingByCategory);
    if (!searchLower) return grouped.slices;
    return grouped.slices.filter((s) => s.name.toLowerCase().includes(searchLower));
  }, [current.spendingByCategory, searchLower]);

  const categoryColorByName = useMemo(() => {
    const map = new Map<string, string>();
    spendSlices.forEach((s, i) => {
      map.set(s.name, s.color ?? getCategoryChartColor(s.name, i));
    });
    return map;
  }, [spendSlices]);

  const topOverBudget = useMemo((): { category: string; pct: number } | null => {
    return budgets.reduce<{ category: string; pct: number } | null>((best, b) => {
      const spent = current.spendingByCategory[b.category] ?? 0;
      const limit = b.limitAmount || 0;
      if (limit <= 0) return best;
      const pct = (spent / limit) * 100;
      if (!best || pct > best.pct) return { category: b.category, pct };
      return best;
    }, null);
  }, [budgets, current.spendingByCategory]);

  const criticalAlerts = useMemo((): CriticalAlert[] => {
    const alerts: CriticalAlert[] = [];
    budgets.forEach((b) => {
      const spent = current.spendingByCategory[b.category] ?? 0;
      const limit = b.limitAmount || 0;
      if (limit <= 0) return;
      const overBy = spent - limit;
      const pct = (spent / limit) * PERCENTAGE_THRESHOLDS.MAX;
      if (overBy > 0) {
        alerts.push({
          id: `over-${b.id}`,
          title: UI_TEXT.BUDGET_EXCEEDED,
          message: `${b.category} has exceeded the monthly limit by ${CURRENCY_SYMBOL}${formatCurrency(overBy)}.`,
          tone: "danger",
        });
      } else if (pct >= PERCENTAGE_THRESHOLDS.WARNING) {
        alerts.push({
          id: `near-${b.id}`,
          title: UI_TEXT.NEARING_LIMIT,
          message: `${b.category} is at ${Math.round(pct)}% of its budget (${CURRENCY_SYMBOL}${formatCurrency(spent)} of ${CURRENCY_SYMBOL}${formatCurrency(limit)}).`,
          tone: "warning",
        });
      }
    });
    goals.forEach((g) => {
      const saved = g.savedAmount ?? g.currentAmount ?? 0;
      const target = g.targetAmount || 0;
      if (target > 0 && saved >= target) {
        alerts.push({
          id: `goal-${g.id}`,
          title: UI_TEXT.GOAL_REACHED,
          message: `Congratulations! You've reached your '${g.title || g.name || "goal"}' savings goal.`,
          tone: "success",
        });
      }
    });
    let filtered = alerts;
    if (searchLower) {
      filtered = alerts.filter(
        (a) => a.title.toLowerCase().includes(searchLower) || a.message.toLowerCase().includes(searchLower),
      );
    }
    return filtered.slice(0, DISPLAY_LIMITS.PREVIEW_ITEMS);
  }, [budgets, goals, current.spendingByCategory, formatCurrency, searchLower]);

  const incomeCategories = useMemo(
    () => ["all", ...Object.keys(current.incomeByCategory).sort()],
    [current.incomeByCategory],
  );

  const incomeRows = useMemo(() => {
    let list = current.filteredTransactions.filter((t) => t.type === "income");
    if (incomeCategory !== "all") {
      list = list.filter((t) => t.category === incomeCategory);
    }
    if (searchLower) {
      list = list.filter(
        (t) =>
          (t.title || t.description || "").toLowerCase().includes(searchLower) ||
          (t.category || "").toLowerCase().includes(searchLower),
      );
    }
    return [...list].sort((a, b) => -compareByDateThenCreatedAt(a, b)).slice(0, 20);
  }, [current.filteredTransactions, incomeCategory, searchLower]);

  const outcomeRows = useMemo(() => {
    let list = current.filteredTransactions.filter((t) => t.type === "expense");
    if (searchLower) {
      list = list.filter(
        (t) =>
          (t.title || t.description || "").toLowerCase().includes(searchLower) ||
          (t.category || "").toLowerCase().includes(searchLower),
      );
    }
    return [...list].sort((a, b) => -compareByDateThenCreatedAt(a, b)).slice(0, 20);
  }, [current.filteredTransactions, searchLower]);

  const currentExpensePoint = monthlyTrend[monthlyTrend.length - 1];

  const handleExportBudgetVsActual = () => {
    exportChartData(
      budgetVsActual.map((r) => ({
        Category: r.category,
        "Budget Limit": r.budget,
        "Actual Spent": r.actual,
        Status: r.over ? UI_TEXT.OVER_BUDGET : UI_TEXT.ON_TRACK,
      })),
      "budget-vs-actual",
    );
  };

  const mobilePeriodControl = canShiftPeriod ? (
    <PeriodShiftPill
      size="xs"
      className={SHELL_LAYOUT.MOBILE_PERIOD_SHIFT_PILL_CLASS}
      label={periodLabel}
      canShift={canShiftPeriod}
      onPrev={() => shiftPeriod(-1)}
      onNext={() => shiftPeriod(1)}
      prevLabel={shiftPrevLabel}
      nextLabel={shiftNextLabel}
    />
  ) : (
    <PeriodPicker variant="chip" align="right" />
  );

  const openReportsTab = () => setTab("reports");
  const handleTaxExport = () => exportTaxAuditReport(transactions);

  return (
    <PageShell>
      <MobileOnly>
        <AnalyticsMobilePageHeader
          periodControl={mobilePeriodControl}
          search={search}
          onSearchChange={setSearch}
          onOpenReports={openReportsTab}
          onTaxExport={handleTaxExport}
        />
      </MobileOnly>

      <AnalyticsDesktopPageHeader
        search={search}
        onSearchChange={setSearch}
        onOpenReports={openReportsTab}
        onTaxExport={handleTaxExport}
      />

      <SegmentedTabs
        ariaLabel={UI_TEXT.ANALYTICS}
        variant="compact"
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: UI_TEXT.OVERVIEW, tone: "brand" },
          { value: "income", label: UI_TEXT.INCOME, tone: "income" },
          { value: "outcome", label: UI_TEXT.OUTCOME, tone: "expense" },
          { value: "budget", label: UI_TEXT.BUDGET, tone: "brand" },
          { value: "reports", label: UI_TEXT.REPORTS_TAB, tone: "brand" },
        ]}
      />

      {searchLower ? (
        <Chip
          as="span"
          tone="brand"
          size="md"
          role="status"
          className="w-full justify-center sm:w-auto sm:justify-start"
        >
          {DESIGN_SYSTEM_UI.ANALYTICS_FILTER_ACTIVE.replace("{query}", search.trim())}
        </Chip>
      ) : null}

      {tab === "overview" && (
        <Stack spacing={{ xs: 2, md: 2.5 }} fullWidth className="min-w-0">
          <AnalyticsBoardSection
            title={DESIGN_SYSTEM_UI.ANALYTICS_BOARD_KEY_METRICS}
            subtitle={periodLabel}
            titleId="analytics-overview-heading"
            enter
          >
          <DsGrid className="items-stretch">
            {txStatus === "loading" ? (
              <>
                {[0, 1, 2, 3].map((i) => (
                  <DsGridItem key={i} size={{ xs: 12, sm: 6, xl: 3 }}>
                    <SkeletonBlock className="!h-36" label={DESIGN_SYSTEM_UI.CHART_LOADING} />
                  </DsGridItem>
                ))}
              </>
            ) : (
              <>
                <DsGridItem size={{ xs: 12, sm: 6, xl: 3 }}>
                  <AnalyticsMetricCard
                    label={UI_TEXT.CURRENT_BALANCE}
                    value={`${CURRENCY_SYMBOL}${formatCurrency(currentBalance)}`}
                    hint={UI_TEXT.CURRENT_BALANCE_HINT}
                    icon={
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary-main">
                        <AccountBalanceWalletIcon className="h-5 w-5" />
                      </span>
                    }
                  />
                </DsGridItem>
                <DsGridItem size={{ xs: 12, sm: 6, xl: 3 }}>
                  <AnalyticsMetricCard
                    label={UI_TEXT.NET_SAVINGS}
                    value={`${CURRENCY_SYMBOL}${formatCurrency(netSavings)}`}
                    hint={`${UI_TEXT.VS_LAST_MONTH} ${CURRENCY_SYMBOL}${formatCurrency(prevNetSavings)}`}
                    icon={
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tertiary/10 text-tertiary">
                        <TrendingUpIcon className="h-5 w-5" />
                      </span>
                    }
                    topRight={
                      formatDelta(netDelta) ? (
                        <Chip
                          as="span"
                          tone={netDelta != null && netDelta >= 0 ? "success" : "expense"}
                          size="sm"
                          leftIcon={
                            netDelta != null && netDelta >= 0 ? (
                              <ArrowUpwardIcon className="h-3 w-3" />
                            ) : (
                              <ArrowDownwardIcon className="h-3 w-3" />
                            )
                          }
                        >
                          {formatDelta(netDelta)}
                        </Chip>
                      ) : null
                    }
                  />
                </DsGridItem>
                <DsGridItem size={{ xs: 12, sm: 6, xl: 3 }}>
                  <AnalyticsMetricCard
                    label={UI_TEXT.MONTHLY_SPEND}
                    value={`${CURRENCY_SYMBOL}${formatCurrency(current.totalExpense)}`}
                    hint={`${UI_TEXT.VS_LAST_MONTH} ${CURRENCY_SYMBOL}${formatCurrency(previous.totalExpense)}`}
                    icon={
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-expense/10 text-expense">
                        <ShoppingCartIcon className="h-5 w-5" />
                      </span>
                    }
                    topRight={
                      formatDelta(spendDelta) ? (
                        <Chip as="span" tone={spendDelta != null && spendDelta <= 0 ? "success" : "expense"} size="sm">
                          {formatDelta(spendDelta)}
                        </Chip>
                      ) : null
                    }
                  />
                </DsGridItem>
                <DsGridItem size={{ xs: 12, sm: 6, xl: 3 }}>
                  <AnalyticsMetricCard
                    label={UI_TEXT.BUDGET_HEALTH}
                    value={`${budgetHealthPct}%`}
                    icon={
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary-main">
                        <HealthAndSafetyIcon className="h-5 w-5" />
                      </span>
                    }
                    topRight={
                      <Chip
                        as="span"
                        tone={
                          budgetHealthStatus === UI_TEXT.AT_RISK
                            ? "expense"
                            : budgetHealthStatus === UI_TEXT.WATCH
                              ? "warning"
                              : "info"
                        }
                        size="sm"
                      >
                        {budgetHealthStatus}
                      </Chip>
                    }
                    footer={
                      <ProgressBar
                        value={budgetHealthPct}
                        className="mt-1 h-1.5"
                        colorClassName="bg-primary-main"
                        trackClassName="bg-surface-high"
                      />
                    }
                  />
                </DsGridItem>
              </>
            )}
          </DsGrid>
          </AnalyticsBoardSection>

          <AnalyticsBoardSection
            title={DESIGN_SYSTEM_UI.ANALYTICS_BOARD_PACE}
            subtitle={UI_TEXT.THIS_PERIOD}
            enter
            enterDelay={1}
          >
          <DsGrid className="items-stretch">
            <DsGridItem size={{ xs: 6, lg: 3 }}>
              <AnalyticsMetricCard
                dense
                label={UI_TEXT.SAVINGS_RATE}
                value={savingsRate == null ? UI_TEXT.NOT_AVAILABLE : `${savingsRate.toFixed(0)}%`}
                hint={UI_TEXT.PERIOD_BALANCE}
                icon={
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-income/10 text-income">
                    <SavingsIcon className="h-4 w-4" />
                  </span>
                }
              />
            </DsGridItem>
            <DsGridItem size={{ xs: 6, lg: 3 }}>
              <AnalyticsMetricCard
                dense
                label={UI_TEXT.AVERAGE_DAILY_SPEND}
                value={`${CURRENCY_SYMBOL}${formatCurrency(avgDailySpend)}`}
                hint={UI_TEXT.THIS_PERIOD}
                icon={
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-expense/10 text-expense">
                    <ShoppingCartIcon className="h-4 w-4" />
                  </span>
                }
              />
            </DsGridItem>
            <DsGridItem size={{ xs: 6, lg: 3 }}>
              <AnalyticsMetricCard
                dense
                label={UI_TEXT.SPEND_VS_INCOME}
                value={spendOfIncome == null ? UI_TEXT.NOT_AVAILABLE : `${Math.round(spendOfIncome)}%`}
                hint={UI_TEXT.OF_INCOME}
                icon={
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary-main">
                    <ShowChartIcon className="h-4 w-4" />
                  </span>
                }
                footer={
                  <ProgressBar
                    value={spendOfIncome == null ? 0 : Math.min(PERCENTAGE_THRESHOLDS.MAX, spendOfIncome)}
                    className="mt-1 h-1.5"
                    colorClassName={
                      spendOfIncome != null && spendOfIncome > PERCENTAGE_THRESHOLDS.MAX
                        ? "bg-expense"
                        : "bg-primary-main"
                    }
                    trackClassName="bg-surface-high"
                  />
                }
              />
            </DsGridItem>
            <DsGridItem size={{ xs: 6, lg: 3 }}>
              <AnalyticsMetricCard
                dense
                label={UI_TEXT.FORECAST_EOY}
                value={`${CURRENCY_SYMBOL}${formatCurrency(eoyForecast)}`}
                hint={UI_TEXT.FORECAST_PACE_HINT}
                icon={
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary-main">
                    <TrendingUpIcon className="h-4 w-4" />
                  </span>
                }
              />
            </DsGridItem>
          </DsGrid>
          </AnalyticsBoardSection>

          <AnalyticsBoardSection
            title={UI_TEXT.CASH_FLOW_FORECAST}
            subtitle={UI_TEXT.CASH_FLOW_FORECAST_SUBTITLE}
            enter
            enterDelay={2}
          >
            <SurfaceCard interactive dense className="min-w-0">
              <Stack spacing={DS_SPACING.SECTION} fullWidth>
                <DsGrid>
                  <DsGridItem size={{ xs: 4 }}>
                    <SurfaceCard dense className="!shadow-none !bg-surface-low/80">
                      <Text variant="caption" color="muted" className="!text-[11px] !font-medium">
                        {UI_TEXT.AVG_INCOME_SHORT}
                      </Text>
                      <Text variant="amount" color="income">
                        {UI_TEXT.INCOME_SYMBOL}
                        {CURRENCY_SYMBOL}
                        {formatCurrency(cashFlowForecast.avgIncome)}
                      </Text>
                    </SurfaceCard>
                  </DsGridItem>
                  <DsGridItem size={{ xs: 4 }}>
                    <SurfaceCard dense className="!shadow-none !bg-surface-low/80">
                      <Text variant="caption" color="muted" className="!text-[11px] !font-medium">
                        {UI_TEXT.AVG_SPEND_SHORT}
                      </Text>
                      <Text variant="amount" color="expense">
                        {UI_TEXT.EXPENSE_SYMBOL}
                        {CURRENCY_SYMBOL}
                        {formatCurrency(cashFlowForecast.avgExpense)}
                      </Text>
                    </SurfaceCard>
                  </DsGridItem>
                  <DsGridItem size={{ xs: 4 }}>
                    <SurfaceCard dense className="!shadow-none !bg-surface-low/80">
                      <Text variant="caption" color="muted" className="!text-[11px] !font-medium">
                        {UI_TEXT.AVG_NET_SHORT}
                      </Text>
                      <Text
                        variant="amount"
                        color={cashFlowForecast.avgNet >= 0 ? "income" : "expense"}
                      >
                        {cashFlowForecast.avgNet >= 0 ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL}
                        {CURRENCY_SYMBOL}
                        {formatCurrency(Math.abs(cashFlowForecast.avgNet))}
                      </Text>
                    </SurfaceCard>
                  </DsGridItem>
                </DsGrid>
                <Stack component="ul" spacing={DS_SPACING.INLINE} className="list-none p-0">
                  {cashFlowForecast.outlook.map((point) => (
                    <Stack
                      component="li"
                      key={point.label}
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      className="rounded-xl bg-primary-soft/20 px-3 py-2"
                    >
                      <Text variant="body" className="!font-medium">
                        {point.label}
                      </Text>
                      <Text
                        variant="amount"
                        color={point.projectedNet >= 0 ? "income" : "expense"}
                      >
                        {point.projectedNet >= 0 ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL}
                        {CURRENCY_SYMBOL}
                        {formatCurrency(Math.abs(point.projectedNet))}
                      </Text>
                    </Stack>
                  ))}
                </Stack>
                <Text variant="caption" color="muted" className="block !text-xs">
                  {UI_TEXT.CASH_FLOW_FORECAST_HINT.replace("{months}", String(DEFAULT_FORECAST_MONTHS_AHEAD))}
                </Text>
                <Stack spacing={DS_SPACING.SECTION} className="border-t border-outline-variant/40 pt-4">
                  <Text variant="body" className="!font-semibold">
                    {UI_TEXT.CASH_FLOW_NEAR_TERM}
                  </Text>
                  <Text variant="caption" color="muted" className="!text-xs">
                    {UI_TEXT.CASH_FLOW_NEAR_TERM_HINT.replace("{date}", nearTermCash.asOfDate)}
                  </Text>
                  <DsGrid>
                    <DsGridItem size={{ xs: 6, sm: 4 }}>
                      <SurfaceCard dense className="!shadow-none !bg-surface-low/80">
                        <Text variant="caption" color="muted" className="!text-xs !font-medium">
                          {UI_TEXT.CASH_FLOW_BILLS_DUE}
                        </Text>
                        <Text variant="amount" color="expense">
                          {CURRENCY_SYMBOL}
                          {formatCurrency(nearTermCash.upcomingBillsTotal)}
                          <span className="ml-1 text-xs font-medium text-on-surface-variant">
                            ({nearTermCash.billCount})
                          </span>
                        </Text>
                      </SurfaceCard>
                    </DsGridItem>
                    <DsGridItem size={{ xs: 6, sm: 4 }}>
                      <SurfaceCard dense className="!shadow-none !bg-surface-low/80">
                        <Text variant="caption" color="muted" className="!text-xs !font-medium">
                          {UI_TEXT.CASH_FLOW_PROJECTED_LEFT}
                        </Text>
                        <Text
                          variant="amount"
                          color={nearTermCash.projectedBalance >= 0 ? "income" : "expense"}
                        >
                          {CURRENCY_SYMBOL}
                          {formatCurrency(nearTermCash.projectedBalance)}
                        </Text>
                      </SurfaceCard>
                    </DsGridItem>
                  </DsGrid>
                </Stack>
              </Stack>
            </SurfaceCard>
          </AnalyticsBoardSection>

          <AnalyticsBoardSection
            title={DESIGN_SYSTEM_UI.ANALYTICS_BOARD_TRENDS}
            enter
            enterDelay={2}
          >
          <AnalyticsChartWidget
            title={UI_TEXT.INCOME_VS_EXPENSES}
            subtitle={UI_TEXT.MONTHLY_TREND}
          >
            <div className="h-56 w-full md:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={incomeExpenseTrend} margin={{ ...CHART_CONFIG.MARGIN, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME_COLORS.GRID} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={chartAxisTickStyle("md")}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={chartAxisTickStyle("sm")}
                    width={48}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${CURRENCY_SYMBOL}${formatCompactCurrency(Number(v) || 0)}`}
                  />
                  <Tooltip
                    formatter={(value) =>
                      formatCurrencyForChart(typeof value === "number" ? value : Number(value) || 0)
                    }
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="income"
                    name={UI_TEXT.INCOME}
                    stroke={CHART_THEME_COLORS.INCOME}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="expense"
                    name={UI_TEXT.EXPENSE}
                    stroke={CHART_THEME_COLORS.EXPENSE}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </AnalyticsChartWidget>

          <DsGrid className="items-stretch">
            <DsGridItem size={{ xs: 12, xl: 8 }}>
              <AnalyticsChartWidget
                title={UI_TEXT.BUDGET_VS_ACTUAL}
                subtitle={UI_TEXT.BUDGET_VS_ACTUAL_SUBTITLE}
                action={
                  <Button size="sm" onClick={handleExportBudgetVsActual}>
                    {UI_TEXT.EXPORT_PDF}
                  </Button>
                }
              >
              {budgetVsActual.length === 0 ? (
                <EmptyState title={UI_TEXT.NO_BUDGETS} description={UI_TEXT.BUDGET_VS_ACTUAL_SUBTITLE} />
              ) : (
                <>
                  <ul className="space-y-4 md:hidden">
                    {budgetVsActual.map((row) => {
                      const maxVal = Math.max(row.budget, row.actual, 1);
                      return (
                        <li key={row.category} className="rounded-xl border border-outline-variant/50 bg-surface-low/40 p-3">
                          <p className="text-sm font-semibold text-brand-deep">{row.category}</p>
                          <div className="mt-3 space-y-2.5">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="w-[4.5rem] shrink-0 text-on-surface-variant">{UI_TEXT.BUDGET_LIMIT}</span>
                              <div className="h-2 min-w-0 flex-1 rounded-full bg-surface-high">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.min(100, (row.budget / maxVal) * 100)}%`,
                                    backgroundColor: BUDGET_LIMIT_COLOR,
                                  }}
                                />
                              </div>
                              <span className="shrink-0 font-numeric tabular-nums text-on-surface-variant">
                                {CURRENCY_SYMBOL}
                                {formatCurrency(row.budget)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="w-[4.5rem] shrink-0 text-on-surface-variant">{UI_TEXT.ACTUAL_SPENT}</span>
                              <div className="h-2 min-w-0 flex-1 rounded-full bg-surface-high">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.min(100, (row.actual / maxVal) * 100)}%`,
                                    backgroundColor: row.over ? OVER_BUDGET_COLOR : ACTUAL_SPENT_COLOR,
                                  }}
                                />
                              </div>
                              <span className="shrink-0 font-numeric tabular-nums text-on-surface-variant">
                                {CURRENCY_SYMBOL}
                                {formatCurrency(row.actual)}
                              </span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="hidden h-64 w-full md:block md:h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={budgetVsActual} margin={{ ...CHART_CONFIG.MARGIN, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME_COLORS.GRID} vertical={false} />
                        <XAxis
                          dataKey="category"
                          tick={chartAxisTickStyle("sm")}
                          axisLine={false}
                          tickLine={false}
                          interval={0}
                          angle={-20}
                          textAnchor="end"
                          height={56}
                        />
                        <YAxis
                          tick={chartAxisTickStyle("sm")}
                          width={44}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${CURRENCY_SYMBOL}${formatCompactCurrency(Number(v) || 0)}`}
                        />
                        <Tooltip
                          formatter={(value) =>
                            formatCurrencyForChart(typeof value === "number" ? value : Number(value) || 0)
                          }
                        />
                        <Bar
                          dataKey="budget"
                          name={UI_TEXT.BUDGET_LIMIT}
                          fill={BUDGET_LIMIT_COLOR}
                          radius={[6, 6, 0, 0]}
                          maxBarSize={28}
                        />
                        <Bar dataKey="actual" name={UI_TEXT.ACTUAL_SPENT} radius={[6, 6, 0, 0]} maxBarSize={28}>
                          {budgetVsActual.map((entry) => (
                            <Cell key={entry.category} fill={entry.over ? OVER_BUDGET_COLOR : ACTUAL_SPENT_COLOR} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-center gap-4 border-t border-outline-variant/40 pt-3 text-xs text-on-surface-variant">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: BUDGET_LIMIT_COLOR }} />
                      {UI_TEXT.BUDGET_LIMIT}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: ACTUAL_SPENT_COLOR }} />
                      {UI_TEXT.ACTUAL_SPENT}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: OVER_BUDGET_COLOR }} />
                      {UI_TEXT.OVER_BUDGET}
                    </span>
                  </div>
                </>
              )}
              </AnalyticsChartWidget>
            </DsGridItem>

            <DsGridItem size={{ xs: 12, xl: 4 }}>
              <AnalyticsChartWidget title={UI_TEXT.EXPENSE_FORECAST} subtitle={UI_TEXT.EXPENSE_FORECAST_SUBTITLE}>
              <div className="min-h-[180px] flex-1">
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={expenseForecast} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="expenseForecastFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_THEME_COLORS.PRIMARY} stopOpacity={0.25} />
                        <stop offset="100%" stopColor={CHART_THEME_COLORS.PRIMARY} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME_COLORS.GRID_SOFT} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={chartAxisTickStyle("sm")}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis hide />
                    <Tooltip
                      formatter={(value) =>
                        formatCurrencyForChart(typeof value === "number" ? value : Number(value) || 0)
                      }
                      labelFormatter={(label) => String(label)}
                    />
                    <Area
                      type="monotone"
                      dataKey="expense"
                      stroke={CHART_THEME_COLORS.PRIMARY}
                      strokeWidth={3}
                      fill="url(#expenseForecastFill)"
                      name={UI_TEXT.EXPENSE}
                      dot={(props) => {
                        const { cx, cy, index, payload } = props;
                        if (cx == null || cy == null) return null;
                        const isCurrent = index === expenseForecast.length - 2 && !payload?.projected;
                        const isProjected = Boolean(payload?.projected);
                        if (!isCurrent && !isProjected) return null;
                        return (
                          <circle
                            key={`dot-${index}`}
                            cx={cx}
                            cy={cy}
                            r={isCurrent ? 6 : 4}
                            fill={isProjected ? CHART_THEME_COLORS.TERTIARY : CHART_THEME_COLORS.PRIMARY}
                            stroke={CHART_THEME_COLORS.DOT_STROKE}
                            strokeWidth={2}
                          />
                        );
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
                {currentExpensePoint && (
                  <p className="mt-1 text-center text-xs font-semibold text-primary-main">
                    {UI_TEXT.CURRENT_LABEL}: {CURRENCY_SYMBOL}
                    {formatCompactCurrency(currentExpensePoint.expense)}
                  </p>
                )}
              </div>
              <SurfaceCard dense className="!border-primary-main/10 !bg-primary-main/5">
                <Stack direction="row" spacing={DS_SPACING.INLINE} alignItems="center" className="mb-1.5 text-primary-main">
                  <LightbulbIcon className="h-4 w-4" />
                  <Text variant="body" className="!text-sm !font-bold !text-primary-main">
                    {UI_TEXT.INSIGHT}
                  </Text>
                </Stack>
                <Text variant="caption" className="!leading-relaxed">
                  {insight}
                </Text>
              </SurfaceCard>
              </AnalyticsChartWidget>
            </DsGridItem>
          </DsGrid>
          </AnalyticsBoardSection>

          <AnalyticsBoardSection
            title={DESIGN_SYSTEM_UI.ANALYTICS_BOARD_COMPOSITION}
            enter
            enterDelay={2}
          >
          <DsGrid className="items-stretch">
            <DsGridItem size={{ xs: 12, lg: 6 }}>
              <DashboardWidget title={UI_TEXT.CATEGORY_DISTRIBUTION}>
              {spendSlices.length === 0 ? (
                <EmptyState title={UI_TEXT.NO_SPENDING_DATA} />
              ) : (
                <DonutChartCard
                  slices={spendSlices}
                  spent={current.totalExpense}
                  limit={budgetLimit || current.totalExpense || 1}
                  formatCurrency={formatCurrency}
                  onCategoryClick={navigateToCategory}
                  className="border-0 bg-transparent p-0 shadow-none"
                />
              )}
              </DashboardWidget>
            </DsGridItem>

            <DsGridItem size={{ xs: 12, lg: 6 }}>
              <DashboardWidget title={UI_TEXT.CRITICAL_ALERTS}>
              {criticalAlerts.length === 0 ? (
                <p className="py-8 text-center text-sm text-on-surface-variant">{UI_TEXT.NO_CRITICAL_ALERTS}</p>
              ) : (
                <ul className="space-y-2">
                  {criticalAlerts.map((alert) => (
                    <li
                      key={alert.id}
                      className="flex gap-3 rounded-xl border border-transparent p-3 transition-colors hover:border-outline-variant/60 hover:bg-surface-low"
                    >
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                          alert.tone === "danger" &&
                            "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-100",
                          alert.tone === "warning" && "bg-amber-100 text-amber-700 dark:text-amber-100",
                          alert.tone === "success" && "bg-green-100 text-income",
                        )}
                      >
                        {alert.tone === "success" ? (
                          <CheckCircleIcon className="h-5 w-5" />
                        ) : (
                          <WarningIcon className="h-5 w-5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-brand-deep">{alert.title}</h4>
                        <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">{alert.message}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                onClick={() => navigateToTab("budgets")}
                className="mt-3 w-full py-2 text-center text-sm font-semibold text-primary-main hover:underline"
              >
                {UI_TEXT.VIEW_ALL_NOTIFICATIONS}
              </button>
              </DashboardWidget>
            </DsGridItem>
          </DsGrid>

          <DashboardWidget
            flushList
            title={UI_TEXT.LARGEST_TRANSACTIONS}
            action={
              <button
                type="button"
                onClick={() => navigateToTab("transactions")}
                className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary-main hover:underline"
              >
                {UI_TEXT.VIEW_ALL}
              </button>
            }
          >
            {largestTransactions.length === 0 ? (
              <div className="px-3 py-6 sm:px-card-pad">
                <EmptyState title={UI_TEXT.NO_TRANSACTIONS} />
              </div>
            ) : (
              <TransactionPanelList
                transactions={largestTransactions}
                formatCurrency={formatCurrency}
                onSelect={() => navigateToTab("transactions")}
              />
            )}
          </DashboardWidget>
          </AnalyticsBoardSection>
        </Stack>
      )}

      {tab === "budget" && (
        <Section title={UI_TEXT.BUDGET} quietTitle enter>
          {topOverBudget && topOverBudget.pct >= 50 && !alertDismissed && (
            <AlertBanner
              tone="budget"
              message={`${topOverBudget.category} spending is ${Math.round(topOverBudget.pct)}% of budget. Consider reducing daily expenses.`}
              onDismiss={() => setAlertDismissed(true)}
            />
          )}

          <DonutChartCard
            slices={spendSlices}
            spent={current.totalExpense}
            limit={budgetLimit || current.totalExpense || 1}
            formatCurrency={formatCurrency}
            onCategoryClick={navigateToCategory}
          />

          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-brand-deep">{UI_TEXT.BUDGET_ITEM}</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBudgetSortDesc((v) => !v)}
                aria-pressed={budgetSortDesc}
                aria-label={budgetSortDesc ? DESIGN_SYSTEM_UI.SORT_DESC : DESIGN_SYSTEM_UI.SORT_ASC}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-on-surface-variant hover:bg-surface-low"
              >
                <FilterListIcon className="h-4 w-4" aria-hidden />
                {UI_TEXT.SORT}
                <span className="inline-flex flex-col leading-none text-[10px]" aria-hidden>
                  <ArrowUpwardIcon className={cn("h-2.5 w-2.5", !budgetSortDesc && "text-primary-main")} />
                  <ArrowDownwardIcon
                    className={cn("h-2.5 w-2.5 -mt-0.5", budgetSortDesc && "text-primary-main")}
                  />
                </span>
              </button>
              <Button
                size="sm"
                leftIcon={<AddIcon className="h-4 w-4" />}
                onClick={() => {
                  setEditingBudget(null);
                  setBudgetModalOpen(true);
                }}
              >
                {UI_TEXT.ADD_BUDGET}
              </Button>
            </div>
          </div>

          {budgets.length === 0 ? (
            <EmptyState title={UI_TEXT.NO_BUDGETS} />
          ) : (
            <ul className="space-y-3">
              {budgetsForList.map((b, i) => (
                  <li key={b.id}>
                    <BudgetItemCard
                      category={b.category}
                      spent={current.spendingByCategory[b.category] ?? 0}
                      limit={b.limitAmount || 0}
                      formatCurrency={formatCurrency}
                      color={categoryColorByName.get(b.category) ?? getCategoryChartColor(b.category, i)}
                      onMenu={() => {
                        setEditingBudget(b);
                        setBudgetModalOpen(true);
                      }}
                    />
                  </li>
                ))}
            </ul>
          )}

          <Button variant="outline" size="sm" className="w-full" onClick={() => navigateToTab("budgets")}>
            {UI_TEXT.VIEW_ALL} {UI_TEXT.BUDGETS}
          </Button>
        </Section>
      )}

      {tab === "income" && (
        <Section title={UI_TEXT.INCOME} quietTitle enter>
          <AnalyticsChartWidget
            title={UI_TEXT.INCOME_ANALYTICS}
            action={<HelpOutlineIcon className="h-4 w-4 text-on-surface-variant" aria-hidden />}
          >
            <Stack spacing={DS_SPACING.SECTION} fullWidth>
            <Stack direction="row" spacing={DS_SPACING.INLINE} alignItems="flex-end">
              <Text
                variant="body"
                className="font-numeric !text-xl !font-bold tracking-tight tabular-nums md:!text-2xl"
              >
                {CURRENCY_SYMBOL}
                {formatCurrency(current.totalIncome)}
              </Text>
              {incomeDelta != null && (
                <span
                  className={cn(
                    "mb-1 inline-flex items-center gap-0.5 text-xs font-semibold",
                    incomeDelta >= 0 ? "text-income" : "text-expense",
                  )}
                >
                  {incomeDelta >= 0 ? (
                    <ArrowUpwardIcon className="h-3 w-3" />
                  ) : (
                    <ArrowDownwardIcon className="h-3 w-3" />
                  )}
                  {Math.abs(incomeDelta).toFixed(1)}%
                </span>
              )}
            </Stack>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incomeTrend} margin={CHART_CONFIG.MARGIN}>
                  <defs>
                    <linearGradient id="incomeBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_THEME_COLORS.PRIMARY_CONTAINER} />
                      <stop offset="100%" stopColor={CHART_THEME_COLORS.PRIMARY} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME_COLORS.GRID} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={chartAxisTickStyle("sm")}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={chartAxisTickStyle("sm")}
                    width={36}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${CURRENCY_SYMBOL}${formatCompactCurrency(Number(v) || 0)}`}
                  />
                  <Tooltip
                    formatter={(value) =>
                      formatCurrencyForChart(typeof value === "number" ? value : Number(value) || 0)
                    }
                  />
                  <Bar dataKey="income" radius={[8, 8, 0, 0]} name={UI_TEXT.INCOME} maxBarSize={36}>
                    {incomeTrend.map((entry) => (
                      <Cell
                        key={entry.label}
                        fill={
                          entry.label === highlightMonthLabel ? "url(#incomeBarGrad)" : CHART_THEME_COLORS.MUTED_BAR
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            </Stack>
          </AnalyticsChartWidget>

          <FilterPills
            variant="underline"
            value={incomeCategory}
            onChange={setIncomeCategory}
            options={incomeCategories.map((c) => ({
              value: c,
              label: c === "all" ? UI_TEXT.ALL : c,
            }))}
          />

          <SurfaceCard disableContentPadding>
            {incomeRows.length === 0 ? (
              <EmptyState title={UI_TEXT.NO_TRANSACTIONS} />
            ) : (
              <TransactionPanelList
                transactions={incomeRows}
                formatCurrency={formatCurrency}
                onSelect={() => navigateToTab("transactions")}
              />
            )}
          </SurfaceCard>

          <Button variant="outline" size="sm" className="w-full" onClick={() => setTab("reports")}>
            {UI_TEXT.VIEW_ALL} {UI_TEXT.REPORTS_TAB}
          </Button>
        </Section>
      )}

      {tab === "outcome" && (
        <Section title={UI_TEXT.OUTCOME} quietTitle enter>
          <AnalyticsChartWidget
            title={UI_TEXT.OUTCOME_ANALYTICS}
            action={<HelpOutlineIcon className="h-4 w-4 text-on-surface-variant" aria-hidden />}
          >
            <Stack spacing={DS_SPACING.SECTION} fullWidth>
            <Stack direction="row" spacing={DS_SPACING.INLINE} alignItems="flex-end">
              <Text
                variant="body"
                className="font-numeric !text-xl !font-bold tracking-tight tabular-nums md:!text-2xl"
              >
                {CURRENCY_SYMBOL}
                {formatCurrency(current.totalExpense)}
              </Text>
              {spendDelta != null && (
                <span
                  className={cn(
                    "mb-1 inline-flex items-center gap-0.5 text-xs font-semibold",
                    spendDelta <= 0 ? "text-income" : "text-expense",
                  )}
                >
                  {spendDelta <= 0 ? (
                    <ArrowDownwardIcon className="h-3 w-3" />
                  ) : (
                    <ArrowUpwardIcon className="h-3 w-3" />
                  )}
                  {Math.abs(spendDelta).toFixed(1)}%
                </span>
              )}
            </Stack>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseTrend} margin={CHART_CONFIG.MARGIN}>
                  <defs>
                    <linearGradient id="outcomeBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_THEME_COLORS.PRIMARY_CONTAINER} />
                      <stop offset="100%" stopColor={CHART_THEME_COLORS.PRIMARY} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME_COLORS.GRID} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={chartAxisTickStyle("sm")}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={chartAxisTickStyle("sm")}
                    width={36}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${CURRENCY_SYMBOL}${formatCompactCurrency(Number(v) || 0)}`}
                  />
                  <Tooltip
                    formatter={(value) =>
                      formatCurrencyForChart(typeof value === "number" ? value : Number(value) || 0)
                    }
                  />
                  <Bar
                    dataKey="expense"
                    radius={[8, 8, 0, 0]}
                    name={UI_TEXT.EXPENSE}
                    maxBarSize={36}
                    cursor="pointer"
                    onClick={(bar) => {
                      const row = bar?.payload as { key?: string } | undefined;
                      if (row?.key) handleTrendMonthKey(row.key);
                    }}
                  >
                    {expenseTrend.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={
                          entry.label === highlightMonthLabel ? "url(#outcomeBarGrad)" : CHART_THEME_COLORS.MUTED_BAR
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            </Stack>
          </AnalyticsChartWidget>

          <DonutChartCard
            slices={spendSlices}
            spent={current.totalExpense}
            limit={budgetLimit || current.totalExpense || 1}
            formatCurrency={formatCurrency}
            onCategoryClick={navigateToCategory}
          />

          <SurfaceCard disableContentPadding>
            {outcomeRows.length === 0 ? (
              <EmptyState title={UI_TEXT.NO_SPENDING_DATA} />
            ) : (
              <TransactionPanelList
                transactions={outcomeRows}
                formatCurrency={formatCurrency}
                onSelect={() => navigateToTab("transactions")}
              />
            )}
          </SurfaceCard>
          <Button variant="outline" size="sm" className="w-full" onClick={() => setTab("reports")}>
            {UI_TEXT.VIEW_ALL} {UI_TEXT.REPORTS_TAB}
          </Button>
        </Section>
      )}

      {tab === "reports" && (
        <Section title={UI_TEXT.REPORTS_TAB} quietTitle enter>
          <ReportsInsightsPanel />
        </Section>
      )}

      <BudgetModal
        open={budgetModalOpen}
        onClose={() => {
          setBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        budget={editingBudget}
      />
    </PageShell>
  );
}

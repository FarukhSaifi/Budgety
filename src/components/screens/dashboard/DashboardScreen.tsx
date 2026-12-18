"use client";

import { useMemo, useState, type ReactNode } from "react";

import Box from "@mui/material/Box";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

import {
  CURRENCY_SYMBOL,
  DATE_FORMAT,
  DESIGN_SYSTEM_UI,
  DISPLAY_LIMITS,
  DS_SPACING,
  ICON_SYSTEM,
  RESPONSIVE,
  UI_TEXT,
} from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { PeriodShiftPill } from "@common";

import {
  Button,
  Chip,
  DsGrid,
  DsGridItem,
  DesktopOnly,
  MobileOnly,
  PageShell,
  Section,
  SkeletonBlock,
  Stack,
  StatBlock,
  SurfaceCard,
  Text,
} from "@ui";

import { BudgetyIcon, IconButton } from "@ui/icons";

import { AskBudgetyTrigger } from "@components/features/chat/AskBudgetyTrigger";
import { GettingStartedCard } from "@components/features/dashboard/GettingStartedCard";
import { NetWorthManageModal, NetWorthWidget } from "@components/features/dashboard/NetWorthWidget";
import { RecentTransactionsCard } from "@components/features/dashboard/RecentTransactionsCard";
import { SafeToSpendWidget } from "@components/features/dashboard/SafeToSpendWidget";
import { SubscriptionAlertWidget } from "@components/features/dashboard/SubscriptionAlertWidget";
import {
  ArrowDownwardIcon,
  ArrowUpwardIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  NotificationsIcon,
  WarningIcon,
} from "@components/icons";
import { BillPreviewRow, BudgetProgress } from "@components/mobile";
import { useAddTransaction } from "@components/shell/AddTransactionProvider";
import { PeriodPicker } from "@components/shell/PeriodPicker";
import { MobileShellMenuButton } from "@components/shell/ShellMobileNav";

import { useAppNavigation } from "@hooks/useAppNavigation";
import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useDashboardHydrating } from "@hooks/useDashboardHydrating";
import { useUiPeriod } from "@hooks/useUiPeriod";
import { useAppSelector } from "@store/hooks";
import { selectPeriodAggregates } from "@store/selectors/periodSelectors";
import { cn } from "@utils/cn";
import { formatHeaderToday, getTimeOfDayGreeting, parseDate } from "@utils/dateUtils";

/** Stable chart shell — prevents CLS while dynamic charts load. */
const CHART_MIN = "min-h-[360px] md:min-h-[400px]";
const HERO_MIN = "sm:min-h-[140px]";
const STAT_MIN = "min-h-0 md:min-h-[96px]";
const STAT_GRID_ITEM_SIZE = { xs: 4, sm: 4, md: 4 } as const;
const STAT_GRID_SPACING = { xs: 1, sm: 1.5, md: 2.5 } as const;
const RECENT_MIN = "min-h-[280px]";
const PLAN_TILE_MIN = "min-h-[140px]";

function ChartFallback({ className }: { className?: string }) {
  return (
    <SkeletonBlock
      className={className}
      minHeightClassName={CHART_MIN}
      label={DESIGN_SYSTEM_UI.CHART_LOADING}
    />
  );
}

const MonthlyTrendChart = dynamic(
  () => import("@components/features/dashboard/MonthlyTrendChart"),
  { loading: () => <ChartFallback />, ssr: false },
);

const CategoryBreakdownChart = dynamic(
  () => import("@components/features/dashboard/CategoryBreakdownChart"),
  { loading: () => <ChartFallback />, ssr: false },
);

function daysUntil(dueDate: string): number | null {
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDueShort(dueDate: string): string {
  const d = parseDate(dueDate);
  return d ? d.format(DATE_FORMAT) : dueDate;
}

function DashboardStatLabel({ short, full }: { short: string; full: string }) {
  return (
    <>
      <MobileOnly>
        <span className="block min-w-0 truncate">{short}</span>
      </MobileOnly>
      <DesktopOnly>
        <span className="block min-w-0 truncate">{full}</span>
      </DesktopOnly>
    </>
  );
}

function DashboardStatPeriodHint({ statusIcon }: { statusIcon?: ReactNode }) {
  return (
    <>
      <MobileOnly>
        <span className="block truncate">{UI_TEXT.THIS_PERIOD_SHORT}</span>
      </MobileOnly>
      <DesktopOnly>
        <Stack direction="row" spacing={DS_SPACING.TIGHT} alignItems="center" component="span">
          {statusIcon}
          <span>{UI_TEXT.THIS_PERIOD}</span>
        </Stack>
      </DesktopOnly>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <Stack spacing={DS_SPACING.SECTION} fullWidth aria-busy="true">
      <SkeletonBlock className="w-full" minHeightClassName={HERO_MIN} label={UI_TEXT.LOADING} />
      <DsGrid spacing={STAT_GRID_SPACING}>
        <DsGridItem size={STAT_GRID_ITEM_SIZE}>
          <SkeletonBlock minHeightClassName={STAT_MIN} label={UI_TEXT.LOADING} />
        </DsGridItem>
        <DsGridItem size={STAT_GRID_ITEM_SIZE}>
          <SkeletonBlock minHeightClassName={STAT_MIN} label={UI_TEXT.LOADING} />
        </DsGridItem>
        <DsGridItem size={STAT_GRID_ITEM_SIZE}>
          <SkeletonBlock minHeightClassName={STAT_MIN} label={UI_TEXT.LOADING} />
        </DsGridItem>
      </DsGrid>
      <Box className={cn("w-full min-w-0", CHART_MIN)}>
        <DsGrid>
          <DsGridItem size={{ xs: 12, lg: 7 }}>
            <ChartFallback />
          </DsGridItem>
          <DsGridItem size={{ xs: 12, lg: 5 }}>
            <ChartFallback />
          </DsGridItem>
        </DsGrid>
      </Box>
      <SkeletonBlock minHeightClassName={RECENT_MIN} label={UI_TEXT.LOADING} />
      <DsGrid>
        <DsGridItem size={{ xs: 12, sm: 6 }}>
          <SkeletonBlock minHeightClassName={PLAN_TILE_MIN} label={UI_TEXT.LOADING} />
        </DsGridItem>
        <DsGridItem size={{ xs: 12, sm: 6 }}>
          <SkeletonBlock minHeightClassName={PLAN_TILE_MIN} label={UI_TEXT.LOADING} />
        </DsGridItem>
      </DsGrid>
      <SkeletonBlock minHeightClassName="min-h-[120px]" label={UI_TEXT.LOADING} />
      <SkeletonBlock minHeightClassName="min-h-[160px]" label={UI_TEXT.LOADING} />
    </Stack>
  );
}

/**
 * Home dashboard — hero net balance, income/expense pair, charts, recent, planning.
 * Skeletons mirror final geometry to keep CLS near zero.
 */
export function DashboardScreen() {
  const navigateToTab = useAppNavigation();
  const router = useRouter();
  const { openAdd } = useAddTransaction();
  const user = useAppSelector((s) => s.auth.user);
  const budgets = useAppSelector((s) => s.budgets.items);
  const bills = useAppSelector((s) => s.bills.items);
  const transactions = useAppSelector((s) => s.transactions.items);
  const dashboardHydrating = useDashboardHydrating();
  const goals = useAppSelector((s) => s.goals.items);
  const debts = useAppSelector((s) => s.debt.items);
  const netWorthItems = useAppSelector((s) => s.netWorth.items);
  const current = useAppSelector(selectPeriodAggregates);
  const { periodLabel, canShiftPeriod, shiftPeriod, shiftPrevLabel, shiftNextLabel } = useUiPeriod();
  const { formatCurrency } = useCurrencyFormatter();
  const [netWorthModalOpen, setNetWorthModalOpen] = useState(false);

  const totalAssets = useMemo(
    () => netWorthItems.reduce((sum, i) => sum + (i.balance || 0), 0),
    [netWorthItems],
  );
  const totalDebt = useMemo(() => debts.reduce((sum, d) => sum + (d.balance || 0), 0), [debts]);

  const safeToSpend = useMemo(() => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const daysLeft = Math.max(1, end.getDate() - now.getDate() + 1);
    const upcomingBillTotal = bills
      .filter((b) => !b.isPaid && b.status !== "paid")
      .filter((b) => {
        const due = new Date(b.dueDate);
        return (
          due.getMonth() === now.getMonth() &&
          due.getFullYear() === now.getFullYear() &&
          due >= now
        );
      })
      .reduce((sum, b) => sum + (b.amount || 0), 0);
    const remainingGoalTarget = goals.reduce(
      (sum, g) => sum + Math.max(0, (g.targetAmount || 0) - (g.savedAmount || 0)) / 12,
      0,
    );
    const amount = current.totalIncome - current.totalExpense - upcomingBillTotal - remainingGoalTarget;
    return { amount, daysLeft, dailyAmount: amount / daysLeft };
  }, [bills, current.totalExpense, current.totalIncome, goals]);

  const budgetLimit = useMemo(
    () =>
      budgets
        .filter((b) => b.period === "monthly")
        .reduce((sum, b) => sum + (b.limitAmount || 0) + (b.rolloverBalance || 0), 0),
    [budgets],
  );

  const upcomingBills = useMemo(
    () =>
      [...bills]
        .filter((b) => !b.isPaid && b.status !== "paid")
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
        .slice(0, DISPLAY_LIMITS.PREVIEW_ITEMS),
    [bills],
  );

  const isDeficit = current.balance < 0;
  const periodBalanceValueColor: "income" | "expense" | "default" = isDeficit
    ? "expense"
    : current.balance > 0
      ? "income"
      : "default";
  const periodBalanceValue = `${isDeficit ? UI_TEXT.EXPENSE_SYMBOL : current.balance > 0 ? UI_TEXT.INCOME_SYMBOL : ""}${CURRENCY_SYMBOL}${formatCurrency(Math.abs(current.balance))}`;
  const savingsRate =
    current.totalIncome > 0 && current.balance > 0
      ? Math.min(100, Math.round((current.balance / current.totalIncome) * 100))
      : null;
  const savingsCaptionSuffix =
    savingsRate !== null
      ? ` · ${DESIGN_SYSTEM_UI.SAVINGS_RATE_PILL.replace("{rate}", String(savingsRate))}`
      : "";
  const netBalanceCaptionMobile = `${DESIGN_SYSTEM_UI.NET_BALANCE_EQUATION_SHORT}${savingsCaptionSuffix}`;
  const netBalanceCaptionDesktop = `${DESIGN_SYSTEM_UI.NET_BALANCE_EQUATION.replace("{period}", periodLabel)}${savingsCaptionSuffix}`;
  const netBalanceAmount = `${isDeficit ? UI_TEXT.EXPENSE_SYMBOL : ""}${CURRENCY_SYMBOL}${formatCurrency(Math.abs(current.balance))}`;
  const netBalanceStatusChip = (
    <Chip
      as="span"
      size="sm"
      tone={isDeficit ? "expense" : "income"}
      leftIcon={
        isDeficit ? (
          <WarningIcon className="h-3 w-3" aria-hidden />
        ) : (
          <CheckCircleIcon className="h-3 w-3" aria-hidden />
        )
      }
      className="w-fit max-w-full"
    >
      {isDeficit
        ? DESIGN_SYSTEM_UI.DEFICIT_BADGE
        : current.totalIncome > 0
          ? DESIGN_SYSTEM_UI.SURPLUS_BADGE
          : UI_TEXT.AVAILABLE_BALANCE}
    </Chip>
  );
  const netBalanceEyebrow = (
    <Text variant="label" className="!normal-case !tracking-normal">
      {UI_TEXT.NET_BALANCE}
    </Text>
  );
  const netBalanceFigure = (
    <Text
      variant="numeric"
      color={isDeficit ? "expense" : "default"}
      className="!text-[1.75rem] md:!text-3xl"
    >
      {netBalanceAmount}
    </Text>
  );

  const firstName =
    user?.displayName?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    UI_TEXT.GREETING_NAME_FALLBACK;
  const initial = firstName.charAt(0).toUpperCase();
  const greeting = getTimeOfDayGreeting();
  const todayLabel = formatHeaderToday();

  /** One compact period control — TopBar owns full picker on desktop. */
  const periodControl = canShiftPeriod ? (
    <PeriodShiftPill
      size="sm"
      label={periodLabel}
      canShift={canShiftPeriod}
      onPrev={() => shiftPeriod(-1)}
      onNext={() => shiftPeriod(1)}
      prevLabel={shiftPrevLabel}
      nextLabel={shiftNextLabel}
    />
  ) : (
    <MobileOnly>
      <PeriodPicker variant="chip" allowRange compact />
    </MobileOnly>
  );

  return (
    <PageShell animate={false}>
      <MobileOnly>
        <Box
          component="header"
          className="flex min-h-11 w-full items-center justify-between gap-3"
        >
          <Stack direction="row" spacing={DS_SPACING.INLINE} alignItems="center" className="min-w-0 flex-1">
            <MobileShellMenuButton />
            <Box className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-sm font-bold text-primary-main">
              {user?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.photoURL}
                  alt={firstName}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                initial
              )}
            </Box>
            <Stack spacing={0} className="min-w-0">
              <Text variant="title" component="h1" truncate>
                {greeting}, {firstName}
              </Text>
              <Text variant="caption" truncate>
                {todayLabel}
              </Text>
            </Stack>
          </Stack>
          <Stack direction="row" spacing={DS_SPACING.TIGHT} alignItems="center" className="shrink-0">
            <AskBudgetyTrigger compact />
            <IconButton
              type="button"
              onClick={() => navigateToTab("bills")}
              icon={NotificationsIcon}
              className={cn(
                "relative rounded-full bg-primary-soft/60 text-brand-deep",
                RESPONSIVE.TOUCH_TARGET_CLASS,
              )}
              aria-label={UI_TEXT.NOTIFICATIONS}
            />
          </Stack>
        </Box>
      </MobileOnly>

      <GettingStartedCard
        userId={user?.uid}
        transactionCount={transactions.length}
        budgetCount={budgets.length}
        billCount={bills.length}
        booting={dashboardHydrating}
      />

      {dashboardHydrating ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* Hero — net balance */}
          <Section>
            <SurfaceCard
              interactive={false}
              className={cn(
                HERO_MIN,
                "!border-primary-main/30 !bg-gradient-to-br from-primary-soft/50 via-card to-card",
              )}
              aria-label={UI_TEXT.NET_BALANCE}
            >
              <MobileOnly>
                <Stack spacing={DS_SPACING.INLINE} fullWidth>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={DS_SPACING.INLINE}
                    className="min-w-0 gap-2"
                  >
                    {netBalanceEyebrow}
                    <div className="shrink-0">{periodControl}</div>
                  </Stack>
                  {netBalanceStatusChip}
                  {netBalanceFigure}
                  <Text variant="caption" className="leading-snug">
                    {netBalanceCaptionMobile}
                  </Text>
                </Stack>
              </MobileOnly>

              <DesktopOnly>
                <Stack spacing={DS_SPACING.SECTION} fullWidth>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={DS_SPACING.INLINE}
                    className="min-w-0 gap-2"
                  >
                    <Stack
                      direction="row"
                      spacing={DS_SPACING.INLINE}
                      alignItems="center"
                      className="min-w-0 flex-wrap gap-y-2"
                    >
                      {netBalanceEyebrow}
                      {netBalanceStatusChip}
                    </Stack>
                    <div className="shrink-0">{periodControl}</div>
                  </Stack>
                  {netBalanceFigure}
                  <Text variant="caption">{netBalanceCaptionDesktop}</Text>
                </Stack>
              </DesktopOnly>
            </SurfaceCard>
          </Section>

          {/* Income / expense / balance — 3-across from xs (mobile summary strip) */}
          <Section>
            <DsGrid spacing={STAT_GRID_SPACING}>
              <DsGridItem size={STAT_GRID_ITEM_SIZE}>
                <StatBlock
                  dense
                  compact
                  className={STAT_MIN}
                  label={
                    <DashboardStatLabel
                      short={UI_TEXT.TOTAL_INCOME_SHORT}
                      full={UI_TEXT.TOTAL_INCOME}
                    />
                  }
                  valueColor="income"
                  value={`${UI_TEXT.INCOME_SYMBOL}${CURRENCY_SYMBOL}${formatCurrency(current.totalIncome)}`}
                  hint={
                    <DashboardStatPeriodHint
                      statusIcon={
                        <ArrowUpwardIcon className="h-3.5 w-3.5 shrink-0 text-income" aria-hidden />
                      }
                    />
                  }
                />
              </DsGridItem>
              <DsGridItem size={STAT_GRID_ITEM_SIZE}>
                <StatBlock
                  dense
                  compact
                  className={STAT_MIN}
                  label={
                    <DashboardStatLabel
                      short={UI_TEXT.TOTAL_EXPENSES_SHORT}
                      full={UI_TEXT.TOTAL_EXPENSES}
                    />
                  }
                  valueColor="expense"
                  value={`${current.totalExpense > 0 ? UI_TEXT.EXPENSE_SYMBOL : ""}${CURRENCY_SYMBOL}${formatCurrency(current.totalExpense)}`}
                  hint={
                    <DashboardStatPeriodHint
                      statusIcon={
                        <ArrowDownwardIcon className="h-3.5 w-3.5 shrink-0 text-expense" aria-hidden />
                      }
                    />
                  }
                />
              </DsGridItem>
              <DsGridItem size={STAT_GRID_ITEM_SIZE}>
                <StatBlock
                  dense
                  compact
                  className={STAT_MIN}
                  label={
                    <DashboardStatLabel
                      short={UI_TEXT.NET_BALANCE_SHORT}
                      full={UI_TEXT.NET_BALANCE}
                    />
                  }
                  valueColor={periodBalanceValueColor}
                  value={periodBalanceValue}
                  hint={
                    <DashboardStatPeriodHint
                      statusIcon={
                        isDeficit ? (
                          <WarningIcon className="h-3.5 w-3.5 shrink-0 text-expense" aria-hidden />
                        ) : current.balance > 0 ? (
                          <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-income" aria-hidden />
                        ) : undefined
                      }
                    />
                  }
                />
              </DsGridItem>
            </DsGrid>
          </Section>

          {/* Charts */}
          <Section>
            {transactions.length === 0 ? (
              <SurfaceCard interactive={false} className={cn(CHART_MIN, "!border-dashed")}>
                <Stack
                  spacing={DS_SPACING.SECTION}
                  alignItems="center"
                  justifyContent="center"
                  className="h-full min-h-[inherit] px-2 text-center"
                >
                  <Text variant="caption" className="max-w-md">
                    {DESIGN_SYSTEM_UI.CHARTS_PREVIEW_AFTER_FIRST_TX}
                  </Text>
                  <Stack
                    direction="row"
                    spacing={DS_SPACING.INLINE}
                    flexWrap="wrap"
                    justifyContent="center"
                  >
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => router.push(APP_ROUTES.transactionsImport)}
                    >
                      {UI_TEXT.IMPORT_BANK_STATEMENT}
                    </Button>
                    <Button variant="outline" size="sm" onClick={openAdd}>
                      {UI_TEXT.ADD_TRANSACTION}
                    </Button>
                  </Stack>
                </Stack>
              </SurfaceCard>
            ) : (
              <Box className="w-full min-w-0">
                <DsGrid className="items-stretch">
                  <DsGridItem size={{ xs: 12, lg: 7 }} className="flex">
                    <MonthlyTrendChart className="min-w-0 flex-1" />
                  </DsGridItem>
                  <DsGridItem size={{ xs: 12, lg: 5 }} className="flex">
                    <CategoryBreakdownChart className="min-w-0 flex-1" />
                  </DsGridItem>
                </DsGrid>
              </Box>
            )}
          </Section>

          {/* Recent activity */}
          <Section>
            <RecentTransactionsCard loading={false} className={RECENT_MIN} />
          </Section>

          {/* Planning */}
          <Section
            title={DESIGN_SYSTEM_UI.PLANNING_AND_OBLIGATIONS}
            titleId="dashboard-planning-heading"
          >
            <DsGrid className="items-stretch">
              <DsGridItem size={{ xs: 12, sm: 6 }} className="flex">
                <SafeToSpendWidget
                  className={cn("min-w-0 flex-1", PLAN_TILE_MIN)}
                  amount={safeToSpend.amount}
                  daysLeft={safeToSpend.daysLeft}
                  dailyAmount={safeToSpend.dailyAmount}
                />
              </DsGridItem>
              <DsGridItem size={{ xs: 12, sm: 6 }} className="flex">
                <NetWorthWidget
                  className={cn("min-w-0 flex-1", PLAN_TILE_MIN)}
                  assets={totalAssets}
                  debt={totalDebt}
                  onManage={() => setNetWorthModalOpen(true)}
                />
              </DsGridItem>
            </DsGrid>

            <NetWorthManageModal
              open={netWorthModalOpen}
              onClose={() => setNetWorthModalOpen(false)}
            />

            <SubscriptionAlertWidget />

            <SurfaceCard>
              <BudgetProgress
                spent={current.totalExpense}
                limit={budgetLimit}
                formatCurrency={formatCurrency}
                onConfigure={() => navigateToTab("budgets")}
              />
            </SurfaceCard>

            <SurfaceCard
              title={UI_TEXT.UPCOMING_BILLS}
              action={
                <button
                  type="button"
                  onClick={() => navigateToTab("bills")}
                  className={cn(
                    "inline-flex items-center gap-0.5 text-xs font-semibold text-primary-main hover:text-primary-dark",
                    ICON_SYSTEM.PRESS_CLASS,
                    ICON_SYSTEM.TRANSITION_CLASS,
                  )}
                >
                  {UI_TEXT.VIEW_ALL}
                  <BudgetyIcon icon={ChevronRightIcon} size="xs" tone="primary" />
                </button>
              }
            >
              {upcomingBills.length === 0 ? (
                <Stack spacing={DS_SPACING.SECTION} alignItems="center" className="py-4">
                  <Text variant="caption">{UI_TEXT.NO_BILL_REMINDERS}</Text>
                  <Button variant="primary" size="sm" onClick={() => navigateToTab("bills")}>
                    {DESIGN_SYSTEM_UI.ADD_BILL_REMINDER}
                  </Button>
                </Stack>
              ) : (
                <Box component="ul" className="m-0 list-none divide-y divide-outline-variant/40 p-0">
                  {upcomingBills.map((bill) => (
                    <Box component="li" key={bill.id}>
                      <BillPreviewRow
                        bill={bill}
                        formatCurrency={formatCurrency}
                        formatDue={formatDueShort}
                        daysLeft={daysUntil(bill.dueDate)}
                        onClick={() => navigateToTab("bills")}
                        className="rounded-none bg-transparent px-0 shadow-none"
                      />
                    </Box>
                  ))}
                </Box>
              )}
            </SurfaceCard>
          </Section>
        </>
      )}
    </PageShell>
  );
}

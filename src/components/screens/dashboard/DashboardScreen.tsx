"use client";

import { useMemo, useState } from "react";

import dynamic from "next/dynamic";

import {
  DESIGN_SYSTEM_UI,
  DISPLAY_LIMITS,
  ICON_SYSTEM,
  PAGE_LAYOUT,
  SHELL_LAYOUT,
  UI_TEXT,
} from "@constants";

import { PeriodShiftPill } from "@common";

import { BudgetyIcon, IconButton } from "@ui/icons";

import { AskBudgetyTrigger } from "@components/features/chat/AskBudgetyTrigger";
import { GettingStartedCard } from "@components/features/dashboard/GettingStartedCard";
import { NetWorthManageModal, NetWorthWidget } from "@components/features/dashboard/NetWorthWidget";
import { RecentTransactionsCard } from "@components/features/dashboard/RecentTransactionsCard";
import { SafeToSpendWidget } from "@components/features/dashboard/SafeToSpendWidget";
import { SubscriptionAlertWidget } from "@components/features/dashboard/SubscriptionAlertWidget";
import SummaryCards from "@components/features/dashboard/SummaryCards";
import { ChevronRightIcon, NotificationsIcon } from "@components/icons";
import { BillPreviewRow, BudgetProgress } from "@components/mobile";
import { PeriodPicker } from "@components/shell/PeriodPicker";
import { MobileShellMenuButton } from "@components/shell/ShellMobileNav";

import { useAppNavigation } from "@hooks/useAppNavigation";
import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useUiPeriod } from "@hooks/useUiPeriod";
import { useAppSelector } from "@store/hooks";
import { selectPeriodAggregates } from "@store/selectors/periodSelectors";
import { cn } from "@utils/cn";
import { formatHeaderToday, getTimeOfDayGreeting } from "@utils/dateUtils";

function ChartFallback({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex min-h-[220px] items-center justify-center rounded-lg border border-outline-variant/60 bg-card text-sm text-on-surface-variant shadow-card ${className}`}
      role="status"
      aria-live="polite"
    >
      {DESIGN_SYSTEM_UI.CHART_LOADING}
    </div>
  );
}

const MonthlyTrendChart = dynamic(() => import("@components/features/dashboard/MonthlyTrendChart"), {
  loading: () => <ChartFallback className="lg:col-span-3" />,
  ssr: false,
});

const CategoryBreakdownChart = dynamic(() => import("@components/features/dashboard/CategoryBreakdownChart"), {
  loading: () => <ChartFallback className="lg:col-span-2" />,
  ssr: false,
});

function daysUntil(dueDate: string): number | null {
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDueShort(dueDate: string): string {
  const d = new Date(dueDate);
  if (Number.isNaN(d.getTime())) return dueDate;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function DashboardScreen() {
  const navigateToTab = useAppNavigation();
  const user = useAppSelector((s) => s.auth.user);
  const budgets = useAppSelector((s) => s.budgets.items);
  const bills = useAppSelector((s) => s.bills.items);
  const transactions = useAppSelector((s) => s.transactions.items);
  const goals = useAppSelector((s) => s.goals.items);
  const debts = useAppSelector((s) => s.debt.items);
  const netWorthItems = useAppSelector((s) => s.netWorth.items);
  const current = useAppSelector(selectPeriodAggregates);
  const { periodLabel, canShiftPeriod, shiftPeriod, shiftPrevLabel, shiftNextLabel } = useUiPeriod();
  const { formatCurrency } = useCurrencyFormatter();
  const [netWorthModalOpen, setNetWorthModalOpen] = useState(false);

  const totalAssets = useMemo(() => netWorthItems.reduce((sum, i) => sum + (i.balance || 0), 0), [netWorthItems]);

  const totalDebt = useMemo(() => debts.reduce((sum, d) => sum + (d.balance || 0), 0), [debts]);

  const safeToSpend = useMemo(() => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const daysLeft = Math.max(1, end.getDate() - now.getDate() + 1);
    const upcomingBillTotal = bills
      .filter((b) => !b.isPaid && b.status !== "paid")
      .filter((b) => {
        const due = new Date(b.dueDate);
        return due.getMonth() === now.getMonth() && due.getFullYear() === now.getFullYear() && due >= now;
      })
      .reduce((sum, b) => sum + (b.amount || 0), 0);
    const remainingGoalTarget = goals.reduce(
      (sum, g) => sum + Math.max(0, (g.targetAmount || 0) - (g.savedAmount || 0)) / 12,
      0,
    );
    const amount = current.totalIncome - current.totalExpense - upcomingBillTotal - remainingGoalTarget;
    return {
      amount,
      daysLeft,
      dailyAmount: amount / daysLeft,
    };
  }, [bills, current.totalExpense, current.totalIncome, goals]);

  const budgetLimit = useMemo(
    () =>
      budgets
        .filter((b) => b.period === "monthly")
        .reduce((sum, b) => sum + (b.limitAmount || 0) + (b.rolloverBalance || 0), 0),
    [budgets],
  );

  const upcomingBills = useMemo(() => {
    return [...bills]
      .filter((b) => !b.isPaid && b.status !== "paid")
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, DISPLAY_LIMITS.PREVIEW_ITEMS);
  }, [bills]);

  const firstName = user?.displayName?.split(" ")[0] || user?.email?.split("@")[0] || UI_TEXT.GREETING_NAME_FALLBACK;
  const initial = firstName.charAt(0).toUpperCase();
  const greeting = getTimeOfDayGreeting();
  const todayLabel = formatHeaderToday();

  return (
    <div className={cn("mx-auto w-full", PAGE_LAYOUT.MAX_WIDTH_CLASS, PAGE_LAYOUT.SECTION_GAP_CLASS, "xl:space-y-6")}>
      {/* Mobile greeting — desktop TopBar already covers search / profile */}
      <header className={SHELL_LAYOUT.MOBILE_SCREEN_HEADER_CLASS}>
        <div className="flex min-w-0 items-center gap-2">
          <MobileShellMenuButton />
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-lg font-bold text-primary-main">
            {user?.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.photoURL} alt={firstName} className="h-full w-full object-cover" />
            ) : (
              initial
            )}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-brand-deep">
              {greeting}, {firstName}
            </h1>
            <p className="truncate text-sm text-on-surface-variant">{todayLabel}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <AskBudgetyTrigger compact className="md:hidden" />
          <IconButton
            type="button"
            onClick={() => navigateToTab("bills")}
            icon={NotificationsIcon}
            className="relative rounded-full bg-primary-soft/60 text-brand-deep hover:bg-primary-soft"
            aria-label={UI_TEXT.NOTIFICATIONS}
          />
        </div>
      </header>

      <GettingStartedCard
        userId={user?.uid}
        transactionCount={transactions.length}
        budgetCount={budgets.length}
        billCount={bills.length}
      />

      {/* Tier 1 — Immediate pulse: period + primary question + summary strip */}
      <section className="space-y-3 md:space-y-4 xl:space-y-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-label text-on-surface-variant">{periodLabel}</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-brand-deep md:text-xl">
              {DESIGN_SYSTEM_UI.HOW_AM_I_DOING}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canShiftPeriod ? (
              <PeriodShiftPill
                size="sm"
                label={periodLabel}
                canShift={canShiftPeriod}
                onPrev={() => shiftPeriod(-1)}
                onNext={() => shiftPeriod(1)}
                prevLabel={shiftPrevLabel}
                nextLabel={shiftNextLabel}
              />
            ) : null}
            {/* Mobile period picker — desktop TopBar already provides global PeriodPicker */}
            <div className={SHELL_LAYOUT.MOBILE_CHROME_ONLY_CLASS}>
              <PeriodPicker allowRange />
            </div>
          </div>
        </div>

        <SummaryCards totalIncome={current.totalIncome} totalExpense={current.totalExpense} balance={current.balance} />
      </section>

      {/* Tier 2 — Analytical & verifiable context */}
      {transactions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-outline-variant/60 bg-card/80 px-4 py-8 text-center shadow-card">
          <p className="text-sm text-on-surface-variant">{DESIGN_SYSTEM_UI.CHARTS_PREVIEW_AFTER_FIRST_TX}</p>
        </div>
      ) : (
        <div className={cn("grid grid-cols-1 lg:grid-cols-5", PAGE_LAYOUT.GRID_GAP_CLASS)}>
          <MonthlyTrendChart className="lg:col-span-3" />
          <CategoryBreakdownChart className="lg:col-span-2" />
        </div>
      )}

      <RecentTransactionsCard />

      {/* Tier 3 — Planning & obligations (below first fold) */}
      <section aria-labelledby="dashboard-planning-heading" className="space-y-4 pt-1">
        <div className="flex items-center gap-3">
          <h2 id="dashboard-planning-heading" className="text-label text-on-surface-variant">
            {DESIGN_SYSTEM_UI.PLANNING_AND_OBLIGATIONS}
          </h2>
          <div className="h-px flex-1 bg-outline-variant/40" aria-hidden />
        </div>

        <div className={cn("grid grid-cols-1 phone-lg:grid-cols-2 md:grid-cols-2", PAGE_LAYOUT.GRID_GAP_CLASS)}>
          <SafeToSpendWidget
            amount={safeToSpend.amount}
            daysLeft={safeToSpend.daysLeft}
            dailyAmount={safeToSpend.dailyAmount}
          />
          <NetWorthWidget assets={totalAssets} debt={totalDebt} onManage={() => setNetWorthModalOpen(true)} />
        </div>

        <NetWorthManageModal open={netWorthModalOpen} onClose={() => setNetWorthModalOpen(false)} />

        <SubscriptionAlertWidget />

        <div
          className={cn(
            "rounded-lg border border-outline-variant/60 bg-card p-card-pad shadow-card",
            ICON_SYSTEM.CARD_HOVER_CLASS,
          )}
        >
          <BudgetProgress
            spent={current.totalExpense}
            limit={budgetLimit}
            formatCurrency={formatCurrency}
            onConfigure={() => navigateToTab("budgets")}
          />
        </div>

        <div
          className={cn(
            "rounded-lg border border-outline-variant/60 bg-card p-card-pad shadow-card",
            ICON_SYSTEM.CARD_HOVER_CLASS,
          )}
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-brand-deep">{UI_TEXT.UPCOMING_BILLS}</h3>
            <button
              type="button"
              onClick={() => navigateToTab("bills")}
              className={cn(
                "inline-flex items-center gap-0.5 text-sm font-semibold text-primary-main hover:text-primary-dark",
                ICON_SYSTEM.PRESS_CLASS,
                ICON_SYSTEM.TRANSITION_CLASS,
              )}
            >
              {UI_TEXT.VIEW_ALL}
              <BudgetyIcon icon={ChevronRightIcon} size="xs" tone="primary" />
            </button>
          </div>
          {upcomingBills.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="text-sm text-on-surface-variant">{UI_TEXT.NO_BILL_REMINDERS}</p>
              <button
                type="button"
                onClick={() => navigateToTab("bills")}
                className="inline-flex min-h-11 items-center rounded-lg bg-primary-main px-4 text-sm font-semibold text-white"
              >
                {DESIGN_SYSTEM_UI.ADD_BILL_REMINDER}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/40">
              {upcomingBills.map((bill) => (
                <li key={bill.id}>
                  <BillPreviewRow
                    bill={bill}
                    formatCurrency={formatCurrency}
                    formatDue={formatDueShort}
                    daysLeft={daysUntil(bill.dueDate)}
                    onClick={() => navigateToTab("bills")}
                    className="rounded-none bg-transparent px-0 shadow-none"
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

    </div>
  );
}

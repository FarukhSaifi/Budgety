"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  CURRENCY_SYMBOL,
  DEFAULT_CATEGORY_TAG_COLOR,
  MONTHS,
  DESIGN_SYSTEM_UI,
  PERCENTAGE_THRESHOLDS,
  RESPONSIVE,
  UI_TEXT,
  VIEW_PERIODS,
} from "@constants";

import { ConfirmDialog, ProgressBar } from "@ui";
import {
  Chip,
  DsGrid,
  DsGridItem,
  PageShell,
  Section,
  Skeleton,
  Stack,
  SurfaceCard,
  Text,
  type ChipTone,
  type TextProps,
} from "@ui";

import { IconButton } from "@ui/icons";

import {
  AccountBalanceWalletIcon,
  AddIcon,
  ApartmentIcon,
  CommuteIcon,
  DeleteIcon,
  DirectionsCarIcon,
  EditIcon,
  FitnessCenterIcon,
  HealthAndSafetyIcon,
  LocalCafeIcon,
  MoreVertIcon,
  MovieIcon,
  RestaurantIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  SubscriptionsIcon,
  WifiIcon,
  WorkIcon,
} from "@components/icons";
import { PageSectionPrimaryAddActions } from "@components/shell/PageSectionPrimaryAddActions";
import { ShellPrimaryCtaButton } from "@components/shell/ShellPrimaryCtaButton";

import { useBudgetCalculations } from "@hooks/useBudgetCalculations";
import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { deleteBudget } from "@store/slices/budgetsSlice";
import { cn } from "@utils/cn";
import { getCategoryChartColor } from "@utils/colorUtils";
import { showSuccess } from "@utils/toast";

import type { Budget } from "@/types";

import { BudgetModal } from "./BudgetModal";

type BudgetStatus = "good" | "near" | "over";

function categoryColor(category: string, index = 0): string {
  return getCategoryChartColor(category, index) || DEFAULT_CATEGORY_TAG_COLOR;
}

function money(symbol: string, formatCurrency: (n: number) => string, amount: number): string {
  return `${symbol}${formatCurrency(amount)}`;
}

function statusForPercent(percent: number): BudgetStatus {
  if (percent >= PERCENTAGE_THRESHOLDS.MAX) return "over";
  if (percent >= PERCENTAGE_THRESHOLDS.WARNING) return "near";
  return "good";
}

function statusChipTone(status: BudgetStatus): ChipTone {
  switch (status) {
    case "over":
      return "expense";
    case "near":
      return "warning";
    default:
      return "success";
  }
}

function statusMeta(status: BudgetStatus): {
  label: string;
  tone: ChipTone;
  amountClassName?: string;
  remainingColor: NonNullable<TextProps["color"]>;
  usedColor: NonNullable<TextProps["color"]>;
} {
  switch (status) {
    case "over":
      return {
        label: UI_TEXT.BUDGET_STATUS_OVER,
        tone: "expense",
        usedColor: "expense",
        remainingColor: "expense",
      };
    case "near":
      return {
        label: UI_TEXT.BUDGET_STATUS_NEAR_LIMIT,
        tone: "warning",
        usedColor: "inherit",
        remainingColor: "inherit",
        amountClassName: "text-warning",
      };
    default:
      return {
        label: UI_TEXT.BUDGET_STATUS_GOOD,
        tone: "success",
        usedColor: "income",
        remainingColor: "income",
      };
  }
}

function categoryIcon(category: string): ReactNode {
  const key = category.toLowerCase();
  const cls = "h-5 w-5";
  if (key.includes("groc") || key.includes("shop")) return <ShoppingCartIcon className={cls} />;
  if (key.includes("dining") || key.includes("restaurant") || key.includes("food")) {
    return <RestaurantIcon className={cls} />;
  }
  if (key.includes("cafe") || key.includes("coffee")) return <LocalCafeIcon className={cls} />;
  if (key.includes("rent") || key.includes("hous") || key.includes("util") || key.includes("apart")) {
    return <ApartmentIcon className={cls} />;
  }
  if (key.includes("entertain") || key.includes("movie")) return <MovieIcon className={cls} />;
  if (key.includes("transport") || key.includes("commute")) return <CommuteIcon className={cls} />;
  if (key.includes("car") || key.includes("fuel")) return <DirectionsCarIcon className={cls} />;
  if (key.includes("health") || key.includes("medical") || key.includes("insur")) {
    return <HealthAndSafetyIcon className={cls} />;
  }
  if (key.includes("fitness") || key.includes("gym")) return <FitnessCenterIcon className={cls} />;
  if (key.includes("subscri") || key.includes("wifi") || key.includes("internet")) {
    return key.includes("wifi") || key.includes("internet") ? (
      <WifiIcon className={cls} />
    ) : (
      <SubscriptionsIcon className={cls} />
    );
  }
  if (key.includes("work") || key.includes("office")) return <WorkIcon className={cls} />;
  if (key.includes("bag") || key.includes("mall")) return <ShoppingBagIcon className={cls} />;
  return <AccountBalanceWalletIcon className={cls} />;
}

function BudgetCardMenu({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <IconButton
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="text-on-surface-variant hover:bg-surface-low hover:text-on-surface"
        aria-label="More options"
        aria-expanded={open}
        icon={MoreVertIcon}
      />
      {open ? (
        <div className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-xl border border-outline-variant/60 bg-card py-1 shadow-elevated">
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-on-surface hover:bg-surface-low"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              onEdit();
            }}
          >
            <EditIcon className="h-4 w-4" />
            {UI_TEXT.EDIT}
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-expense hover:bg-red-50"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              onDelete();
            }}
          >
            <DeleteIcon className="h-4 w-4" />
            {UI_TEXT.DELETE}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function BudgetListSkeleton() {
  return (
    <DsGrid>
      {[0, 1, 2].map((i) => (
        <DsGridItem key={i} size={{ xs: 12, md: 6, lg: 4 }}>
          <SurfaceCard interactive={false} enter>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Skeleton variant="circular" width={44} height={44} />
                <Stack spacing={0.75} className="min-w-0 flex-1">
                  <Skeleton variant="text" width="60%" height={18} />
                  <Skeleton variant="text" width="40%" height={14} />
                </Stack>
              </Stack>
              <Skeleton variant="rounded" height={8} className="w-full" />
            </Stack>
          </SurfaceCard>
        </DsGridItem>
      ))}
    </DsGrid>
  );
}

export function BudgetsScreen() {
  const dispatch = useAppDispatch();
  const budgets = useAppSelector((state) => state.budgets.items);
  const fetchStatus = useAppSelector((state) => state.budgets.status);
  const transactions = useAppSelector((state) => state.transactions.items);
  const { viewPeriod, selectedMonth, selectedYear } = useAppSelector((state) => state.ui);
  const { formatCurrency, numericClassName } = useCurrencyFormatter();

  const { spendingByCategory } = useBudgetCalculations(
    transactions,
    viewPeriod,
    selectedMonth,
    selectedYear,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (b: Budget) => {
    setEditing(b);
    setModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await dispatch(deleteBudget(pendingDelete.id)).unwrap();
      showSuccess(UI_TEXT.SUCCESS_BUDGET_DELETED);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const visibleBudgets = useMemo(() => {
    return budgets.filter((b) => {
      if (b.year != null && b.year !== selectedYear) return false;
      if (viewPeriod === VIEW_PERIODS.MONTHLY && b.period === "monthly" && b.month != null) {
        return b.month === selectedMonth;
      }
      return true;
    });
  }, [budgets, selectedMonth, selectedYear, viewPeriod]);

  const { totalSpent, totalLimit, usedPct, summaryStatus } = useMemo(() => {
    const spent = visibleBudgets.reduce(
      (sum, b) => sum + (spendingByCategory[b.category] ?? 0),
      0,
    );
    const limit = visibleBudgets.reduce((sum, b) => sum + (b.limitAmount || 0), 0);
    const pct = limit > 0 ? (spent / limit) * 100 : 0;
    return {
      totalSpent: spent,
      totalLimit: limit,
      usedPct: pct,
      summaryStatus: statusForPercent(pct),
    };
  }, [visibleBudgets, spendingByCategory]);

  const summaryMeta = statusMeta(summaryStatus);
  const periodChip =
    viewPeriod === VIEW_PERIODS.YEARLY
      ? String(selectedYear)
      : `${MONTHS[selectedMonth - 1]?.slice(0, 3) ?? ""} ${selectedYear}`;
  const isInitialLoad = fetchStatus === "loading" && budgets.length === 0;

  const headerActions = (
    <PageSectionPrimaryAddActions label={UI_TEXT.ADD_BUDGET} onClick={openAdd} />
  );

  return (
    <PageShell>
      <Section
        title={UI_TEXT.BUDGETS}
        titleComponent="h1"
        titleClassName="md:hidden"
        eyebrow={UI_TEXT.BUDGETS_SUBTITLE}
        actions={headerActions}
        pageToolbarHeader
        enter
      />

      {isInitialLoad ? (
        <>
          <SurfaceCard interactive={false} enter>
            <Stack spacing={2}>
              <Skeleton variant="text" width="30%" height={14} />
              <Skeleton variant="text" width="50%" height={36} />
              <Skeleton variant="rounded" height={10} className="w-full" />
            </Stack>
          </SurfaceCard>
          <BudgetListSkeleton />
        </>
      ) : null}

      {!isInitialLoad && visibleBudgets.length > 0 ? (
        <SurfaceCard enter interactive={false} aria-label={UI_TEXT.TOTAL_SPENT}>
          <Stack spacing={2}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
              <Text variant="label">{UI_TEXT.TOTAL_SPENT}</Text>
              <Chip as="span" tone="brand" size="sm">
                {periodChip}
              </Chip>
            </Stack>
            <Text variant="body" className={cn("font-numeric !text-2xl !font-bold tabular-nums", numericClassName)}>
              {money(CURRENCY_SYMBOL, formatCurrency, totalSpent)}
            </Text>
            <ProgressBar value={usedPct} className="h-2.5" />
            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
              <Text variant="caption">
                {UI_TEXT.LIMIT_LABEL}: {money(CURRENCY_SYMBOL, formatCurrency, totalLimit)}
              </Text>
              <Text variant="body" color={summaryMeta.usedColor} className="!text-sm font-semibold">
                {Math.round(usedPct)}% {UI_TEXT.USED_LABEL}
              </Text>
            </Stack>
            <Chip as="span" tone={statusChipTone(summaryStatus)} size="sm">
              {summaryMeta.label}
            </Chip>
          </Stack>
        </SurfaceCard>
      ) : null}

      {!isInitialLoad ? (
        <Section enter enterDelay={1}>
          {visibleBudgets.length === 0 ? (
            <SurfaceCard
              enter
              interactive={false}
              className="!border-dashed !border-outline-variant/70 !bg-card/80"
              aria-label={UI_TEXT.NO_BUDGETS}
            >
              <Stack spacing={2} alignItems="center" className="py-6 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-main">
                  <AccountBalanceWalletIcon className="h-6 w-6" aria-hidden />
                </span>
                <Text variant="body">{UI_TEXT.NO_BUDGETS}</Text>
                <Text variant="caption" className="max-w-sm">
                  {DESIGN_SYSTEM_UI.NO_BUDGET_CONFIGURED_HINT}
                </Text>
                <ShellPrimaryCtaButton
                  label={UI_TEXT.ADD_BUDGET}
                  size="md"
                  onClick={openAdd}
                >
                  {DESIGN_SYSTEM_UI.CREATE_FIRST_BUDGET}
                </ShellPrimaryCtaButton>
              </Stack>
            </SurfaceCard>
          ) : (
            <DsGrid>
              {visibleBudgets.map((b, index) => {
                const spent = spendingByCategory[b.category] ?? 0;
                const limit = b.limitAmount || 0;
                const percent = limit > 0 ? (spent / limit) * 100 : 0;
                const remaining = limit - spent;
                const status = statusForPercent(percent);
                const meta = statusMeta(status);
                const over = status === "over";
                const color = categoryColor(b.category, index);
                const delay = (Math.min(index, 2) % 3) as 0 | 1 | 2;

                return (
                  <DsGridItem key={b.id} size={{ xs: 12, md: 6, lg: 4 }}>
                    <SurfaceCard enter enterDelay={delay} aria-label={b.category}>
                      <Stack spacing={2}>
                        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
                          <button
                            type="button"
                            onClick={() => openEdit(b)}
                            className={cn(
                              "flex min-w-0 flex-1 items-center gap-3 text-left",
                              "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-main/30 rounded-lg",
                            )}
                          >
                            <span
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white"
                              style={{ backgroundColor: color }}
                            >
                              {categoryIcon(b.category)}
                            </span>
                            <Stack spacing={0.25} className="min-w-0">
                              <Text variant="subtitle" truncate className="!text-sm">
                                {b.category}
                              </Text>
                              <Text variant="caption" className="capitalize">
                                {b.period}
                              </Text>
                            </Stack>
                          </button>
                          <Stack direction="row" spacing={0.5} alignItems="center" className="shrink-0">
                            <Chip as="span" tone={meta.tone} size="sm">
                              {meta.label}
                            </Chip>
                            <BudgetCardMenu
                              onEdit={() => openEdit(b)}
                              onDelete={() => setPendingDelete(b)}
                            />
                          </Stack>
                        </Stack>

                        <Stack direction="row" alignItems="flex-end" justifyContent="space-between" spacing={2}>
                          <Stack spacing={0.25}>
                            <Text variant="label">{UI_TEXT.SPENT}</Text>
                            <Text variant="subtitle" className={cn("!text-lg", numericClassName)}>
                              {money(CURRENCY_SYMBOL, formatCurrency, spent)}
                            </Text>
                          </Stack>
                          <Stack spacing={0.25} alignItems="flex-end">
                            <Text variant="label">{over ? UI_TEXT.OVER_BUDGET : UI_TEXT.REMAINING}</Text>
                            <Text
                              variant="body"
                              color={meta.remainingColor}
                              className={cn("font-semibold", numericClassName, meta.amountClassName)}
                            >
                              {over ? "-" : ""}
                              {money(CURRENCY_SYMBOL, formatCurrency, Math.abs(remaining))}
                            </Text>
                          </Stack>
                        </Stack>

                        <ProgressBar value={percent} className="h-2" fillColor={color} />
                        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
                          <Text variant="caption">{money(CURRENCY_SYMBOL, formatCurrency, 0)}</Text>
                          <Text variant="caption">{money(CURRENCY_SYMBOL, formatCurrency, limit)}</Text>
                        </Stack>
                      </Stack>
                    </SurfaceCard>
                  </DsGridItem>
                );
              })}
            </DsGrid>
          )}

          {visibleBudgets.length > 0 ? (
            <button
              type="button"
              onClick={openAdd}
              className={cn(
                "w-full rounded-lg border-2 border-dashed border-primary-soft bg-surface/60 px-4 py-8 text-primary-main",
                "transition-colors duration-fast ease-standard",
                "hover:border-primary-main/40 hover:bg-primary-soft/30",
                RESPONSIVE.TOUCH_TARGET_CLASS,
                "motion-section-enter motion-section-enter-delay-2",
              )}
            >
              <Stack spacing={1.5} alignItems="center">
                <span
                  className={cn(
                    "inline-flex items-center justify-center rounded-full border border-primary-soft bg-card shadow-card",
                    RESPONSIVE.TOUCH_TARGET_CLASS,
                  )}
                >
                  <AddIcon className="h-5 w-5" aria-hidden />
                </span>
                <Text variant="body" color="primary" className="!font-semibold">
                  {UI_TEXT.ADD_CATEGORY_BUDGET}
                </Text>
              </Stack>
            </button>
          ) : null}
        </Section>
      ) : null}

      <BudgetModal open={modalOpen} onClose={() => setModalOpen(false)} budget={editing} />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={UI_TEXT.DELETE_BUDGET_TITLE}
        message={UI_TEXT.CONFIRM_DELETE_BUDGET}
        confirmLabel={UI_TEXT.DELETE}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </PageShell>
  );
}
"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  CURRENCY_SYMBOL,
  ERROR_MESSAGES,
  GOAL_QUICK_DEPOSIT_AMOUNTS,
  PAGE_LAYOUT,
  PERCENTAGE_THRESHOLDS,
  RESPONSIVE,
  UI_TEXT,
} from "@constants";

import { Badge, Button, ConfirmDialog, EmptyState, PageHeader, ProgressBar, StatCard } from "@common";

import { AddIcon, DeleteIcon, EditIcon, FlagIcon } from "@components/icons";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useDateFormatter } from "@hooks/useDateFormatter";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { deleteGoal, updateGoal } from "@store/slices/goalsSlice";
import { cn } from "@utils/cn";
import { hapticTap } from "@utils/feedback";
import { goalMonthlyPaceAmount } from "@utils/goalPace";
import { showError, showSuccess } from "@utils/toast";

import type { Goal } from "@/types";

import { GoalModal } from "./GoalModal";

export function GoalsScreen() {
  const dispatch = useAppDispatch();
  const goals = useAppSelector((state) => state.goals.items);
  const userId = useAppSelector((state) => state.auth.user?.uid);
  const { formatCurrency, numericClassName } = useCurrencyFormatter();
  const { formatDate } = useDateFormatter();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pulseGoalId, setPulseGoalId] = useState<string | null>(null);
  const [contributingGoalId, setContributingGoalId] = useState<string | null>(null);
  const achievedRef = useRef<Record<string, boolean>>({});

  const totals = useMemo(
    () =>
      goals.reduce(
        (acc, g) => ({
          target: acc.target + (g.targetAmount || 0),
          saved: acc.saved + (g.savedAmount || 0),
        }),
        { target: 0, saved: 0 },
      ),
    [goals],
  );

  useEffect(() => {
    let pulseTimeoutId: ReturnType<typeof setTimeout> | undefined;
    for (const g of goals) {
      const percent = g.targetAmount > 0 ? (g.savedAmount / g.targetAmount) * 100 : 0;
      const achieved = percent >= PERCENTAGE_THRESHOLDS.MAX;
      const prev = achievedRef.current[g.id];
      if (prev === undefined) {
        achievedRef.current[g.id] = achieved;
        continue;
      }
      if (!prev && achieved) {
        setPulseGoalId(g.id);
        hapticTap();
        if (pulseTimeoutId !== undefined) clearTimeout(pulseTimeoutId);
        pulseTimeoutId = setTimeout(() => {
          setPulseGoalId((current) => (current === g.id ? null : current));
        }, 900);
      }
      achievedRef.current[g.id] = achieved;
    }
    return () => {
      if (pulseTimeoutId !== undefined) clearTimeout(pulseTimeoutId);
    };
  }, [goals]);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (g: Goal) => {
    setEditing(g);
    setModalOpen(true);
  };

  const quickDeposit = async (g: Goal, amount: number) => {
    if (!userId || amount <= 0) return;
    const nextSaved = Math.min(g.targetAmount || 0, (g.savedAmount || 0) + amount);
    if (nextSaved === g.savedAmount) return;
    setContributingGoalId(g.id);
    try {
      await dispatch(
        updateGoal({
          id: g.id,
          userId,
          patch: { savedAmount: nextSaved },
        }),
      ).unwrap();
      showSuccess(UI_TEXT.SUCCESS_GOAL_SAVED);
      hapticTap();
    } catch {
      showError(ERROR_MESSAGES.SAVE_FAILED);
    } finally {
      setContributingGoalId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await dispatch(deleteGoal(pendingDelete.id)).unwrap();
      showSuccess(UI_TEXT.SUCCESS_GOAL_DELETED);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={cn("mx-auto", PAGE_LAYOUT.MAX_WIDTH_CLASS, PAGE_LAYOUT.SECTION_GAP_CLASS)}>
      <PageHeader
        className="md:hidden"
        title={UI_TEXT.GOALS}
        subtitle={UI_TEXT.SAVINGS_GOALS}
        trailing={
          <button
            type="button"
            onClick={openAdd}
            className={cn(
              RESPONSIVE.TOUCH_TARGET_CLASS,
              "inline-flex items-center justify-center rounded-full bg-primary-main text-white shadow-sm",
            )}
            aria-label={UI_TEXT.ADD_GOAL}
          >
            <AddIcon className="h-5 w-5" aria-hidden />
          </button>
        }
      />

      <div className="hidden items-center justify-between md:flex">
        <div>
          <h2 className="text-lg font-bold text-brand-deep">{UI_TEXT.GOALS}</h2>
          <p className="text-sm text-on-surface-variant">{UI_TEXT.SAVINGS_GOALS}</p>
        </div>
        <Button leftIcon={<AddIcon className="h-4 w-4" />} onClick={openAdd}>
          {UI_TEXT.ADD_GOAL}
        </Button>
      </div>

      {goals.length > 0 && (
        <div className="grid grid-cols-1 gap-3 phone-lg:grid-cols-2 sm:grid-cols-3">
          <StatCard label={UI_TEXT.TOTAL_GOALS} value={goals.length} tone="brand" />
          <StatCard label={UI_TEXT.TOTAL_TARGET} value={`${CURRENCY_SYMBOL}${formatCurrency(totals.target)}`} />
          <StatCard
            label={UI_TEXT.TOTAL_SAVED}
            value={`${CURRENCY_SYMBOL}${formatCurrency(totals.saved)}`}
            tone="income"
          />
        </div>
      )}

      {goals.length === 0 ? (
        <EmptyState
          icon={<FlagIcon className="h-5 w-5" />}
          title={UI_TEXT.NO_GOALS}
          action={<Button onClick={openAdd}>{UI_TEXT.ADD_GOAL}</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 phone-lg:grid-cols-2 xl:grid-cols-3">
          {goals.map((g) => {
            const percent = g.targetAmount > 0 ? (g.savedAmount / g.targetAmount) * 100 : 0;
            const achieved = percent >= PERCENTAGE_THRESHOLDS.MAX;
            const pulsing = pulseGoalId === g.id;
            const pace = goalMonthlyPaceAmount(g);
            const paceLabel =
              pace != null
                ? UI_TEXT.GOAL_SAVE_PACE_HINT.replace(
                    "{amount}",
                    `${CURRENCY_SYMBOL}${formatCurrency(pace)}`,
                  )
                : null;
            const depositBusy = contributingGoalId === g.id;
            return (
              <div
                key={g.id}
                className={cn(
                  "rounded-card border border-outline-variant/60 bg-card p-4 shadow-card",
                  pulsing && "motion-goal-pulse",
                )}
              >
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-brand-deep">{g.title}</p>
                    <p className="text-xs text-on-surface-variant">
                      {UI_TEXT.DUE} {formatDate(g.targetDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(g)}
                      className={cn(
                        RESPONSIVE.TOUCH_TARGET_CLASS,
                        "inline-flex items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-low hover:text-primary-main",
                      )}
                      aria-label={UI_TEXT.EDIT}
                    >
                      <EditIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(g)}
                      className={cn(
                        RESPONSIVE.TOUCH_TARGET_CLASS,
                        "inline-flex items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-red-50 hover:text-expense",
                      )}
                      aria-label={UI_TEXT.DELETE}
                    >
                      <DeleteIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mb-2 flex items-end justify-between">
                  <p className={cn("text-lg font-semibold text-brand-deep", numericClassName)}>
                    {CURRENCY_SYMBOL}
                    {formatCurrency(g.savedAmount)}
                  </p>
                  <p className={cn("text-sm text-on-surface-variant", numericClassName)}>
                    / {CURRENCY_SYMBOL}
                    {formatCurrency(g.targetAmount)}
                  </p>
                </div>

                <ProgressBar value={percent} colorClassName={achieved ? "bg-income" : "bg-primary-main"} />

                <div className="mt-2 flex items-center justify-between">
                  <span className={cn("text-xs font-medium text-on-surface-variant", numericClassName)}>
                    {UI_TEXT.PROGRESS}: {percent.toFixed(0)}%
                  </span>
                  {achieved && (
                    <Badge tone="success" className={cn(pulsing && "motion-goal-pulse")}>
                      {UI_TEXT.GOAL_COMPLETE_BADGE}
                    </Badge>
                  )}
                </div>

                {paceLabel && !achieved ? (
                  <p className={cn("mt-2 text-xs text-on-surface-variant", numericClassName)}>{paceLabel}</p>
                ) : null}

                {!achieved ? (
                  <div className="mt-3 border-t border-outline-variant/40 pt-3">
                    <p className="mb-2 text-xs font-semibold text-brand-deep">{UI_TEXT.GOAL_ADD_SAVED}</p>
                    <div className="flex flex-wrap gap-2">
                      {GOAL_QUICK_DEPOSIT_AMOUNTS.map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          disabled={depositBusy}
                          onClick={() => quickDeposit(g, amount)}
                          className={cn(
                            "rounded-full border border-outline-variant/60 bg-surface-low px-3 py-1.5 text-xs font-semibold text-brand-deep transition-colors",
                            "hover:border-primary-main/40 hover:bg-primary-soft hover:text-primary-main",
                            "disabled:cursor-not-allowed disabled:opacity-60",
                            numericClassName,
                          )}
                          aria-label={UI_TEXT.GOAL_QUICK_DEPOSIT_ARIA.replace(
                            "{amount}",
                            `${CURRENCY_SYMBOL}${formatCurrency(amount)}`,
                          )}
                        >
                          +{CURRENCY_SYMBOL}
                          {formatCurrency(amount)}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={depositBusy}
                        onClick={() => openEdit(g)}
                        className="rounded-full border border-dashed border-outline-variant/80 px-3 py-1.5 text-xs font-medium text-on-surface-variant hover:border-primary-main/40 hover:text-primary-main disabled:opacity-60"
                      >
                        {UI_TEXT.GOAL_QUICK_DEPOSIT_CUSTOM}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <GoalModal open={modalOpen} onClose={() => setModalOpen(false)} goal={editing} />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={UI_TEXT.DELETE_GOAL_TITLE}
        message={UI_TEXT.CONFIRM_DELETE_GOAL}
        confirmLabel={UI_TEXT.DELETE}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

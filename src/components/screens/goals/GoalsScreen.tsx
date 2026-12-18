"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import Box from "@mui/material/Box";

import {
  CURRENCY_SYMBOL,
  ERROR_MESSAGES,
  GOAL_QUICK_DEPOSIT_AMOUNTS,
  ICON_SYSTEM,
  PERCENTAGE_THRESHOLDS,
  RESPONSIVE,
  UI_TEXT,
} from "@constants";

import {
  Chip,
  ConfirmDialog,
  DsGrid,
  DsGridItem,
  EmptyState,
  PageShell,
  ProgressBar,
  Section,
  SkeletonBlock,
  Stack,
  SurfaceCard,
  Text,
} from "@ui";

import { IconButton } from "@ui/icons";

import { DeleteIcon, EditIcon, FlagIcon } from "@components/icons";
import { PageSectionPrimaryAddActions } from "@components/shell/PageSectionPrimaryAddActions";
import { ShellPrimaryCtaButton } from "@components/shell/ShellPrimaryCtaButton";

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
  const goalsStatus = useAppSelector((state) => state.goals.status);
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

  const overallPercent = totals.target > 0 ? (totals.saved / totals.target) * 100 : 0;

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

  const headerActions = (
    <PageSectionPrimaryAddActions label={UI_TEXT.ADD_GOAL} onClick={openAdd} />
  );

  return (
    <PageShell>
      <Section
        title={UI_TEXT.GOALS}
        titleComponent="h1"
        titleClassName="md:hidden"
        eyebrow={UI_TEXT.GOALS_PAGE_SUBTITLE}
        actions={headerActions}
        pageToolbarHeader
        enter
      />

      {goals.length > 0 ? (
        <Section title={UI_TEXT.TOTAL_SAVED} enter enterDelay={1}>
          <DsGrid>
            <DsGridItem size={{ xs: 12, sm: 4 }}>
              <SurfaceCard dense enter enterDelay={1}>
                <Stack spacing={0.5}>
                  <Text variant="label">{UI_TEXT.TOTAL_GOALS}</Text>
                  <Text variant="body" className="font-numeric !text-xl !font-bold tabular-nums md:!text-2xl">
                    {goals.length}
                  </Text>
                </Stack>
              </SurfaceCard>
            </DsGridItem>
            <DsGridItem size={{ xs: 12, sm: 4 }}>
              <SurfaceCard dense enter enterDelay={2}>
                <Stack spacing={0.5}>
                  <Text variant="label">{UI_TEXT.TOTAL_TARGET}</Text>
                  <Text
                    variant="body"
                    className={cn("font-numeric !text-xl !font-bold tabular-nums md:!text-2xl", numericClassName)}
                  >
                    {CURRENCY_SYMBOL}
                    {formatCurrency(totals.target)}
                  </Text>
                </Stack>
              </SurfaceCard>
            </DsGridItem>
            <DsGridItem size={{ xs: 12, sm: 4 }}>
              <SurfaceCard dense enter enterDelay={2}>
                <Stack spacing={0.5}>
                  <Text variant="label">{UI_TEXT.TOTAL_SAVED}</Text>
                  <Text
                    variant="body"
                    color="income"
                    className={cn("font-numeric !text-xl !font-bold tabular-nums md:!text-2xl", numericClassName)}
                  >
                    {CURRENCY_SYMBOL}
                    {formatCurrency(totals.saved)}
                  </Text>
                  <Text variant="caption" className={numericClassName}>
                    {overallPercent.toFixed(0)}% {UI_TEXT.PROGRESS.toLowerCase()}
                  </Text>
                </Stack>
              </SurfaceCard>
            </DsGridItem>
          </DsGrid>
        </Section>
      ) : null}

      <Section enter enterDelay={2}>
        {goalsStatus === "loading" && goals.length === 0 ? (
          <Stack spacing={2}>
            <SkeletonBlock minHeightClassName="min-h-[160px]" label={UI_TEXT.LOADING} />
            <SkeletonBlock minHeightClassName="min-h-[160px]" label={UI_TEXT.LOADING} />
          </Stack>
        ) : goals.length === 0 ? (
          <EmptyState
            icon={<FlagIcon className="h-6 w-6" />}
            title={UI_TEXT.NO_GOALS}
            action={
              <ShellPrimaryCtaButton label={UI_TEXT.ADD_GOAL} onClick={openAdd} />
            }
          />
        ) : (
          <DsGrid>
            {goals.map((g, index) => {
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
                <DsGridItem key={g.id} size={{ xs: 12, sm: 6, xl: 4 }}>
                  <SurfaceCard
                    dense
                    enter
                    enterDelay={(index % 3) as 0 | 1 | 2}
                    className={cn(pulsing && "motion-goal-pulse")}
                  >
                    <Stack spacing={2}>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                        <Box className="min-w-0">
                          <Text variant="body" className="!font-semibold">
                            {g.title}
                          </Text>
                          <Text variant="caption">
                            {UI_TEXT.DUE} {formatDate(g.targetDate)}
                          </Text>
                        </Box>
                        <Stack direction="row" spacing={0.25}>
                          <IconButton
                            type="button"
                            onClick={() => openEdit(g)}
                            icon={EditIcon}
                            className={cn(RESPONSIVE.TOUCH_TARGET_CLASS, ICON_SYSTEM.PRESS_CLASS)}
                            aria-label={UI_TEXT.EDIT}
                          />
                          <IconButton
                            type="button"
                            onClick={() => setPendingDelete(g)}
                            icon={DeleteIcon}
                            className={cn(RESPONSIVE.TOUCH_TARGET_CLASS, ICON_SYSTEM.PRESS_CLASS)}
                            aria-label={UI_TEXT.DELETE}
                          />
                        </Stack>
                      </Stack>

                      <Stack direction="row" justifyContent="space-between" alignItems="flex-end">
                        <Text variant="title" className={cn("tabular-nums", numericClassName)}>
                          {CURRENCY_SYMBOL}
                          {formatCurrency(g.savedAmount)}
                        </Text>
                        <Text variant="caption" className={cn("tabular-nums", numericClassName)}>
                          / {CURRENCY_SYMBOL}
                          {formatCurrency(g.targetAmount)}
                        </Text>
                      </Stack>

                      <ProgressBar
                        value={percent}
                        colorClassName={achieved ? "bg-income" : "bg-primary-main"}
                      />

                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Text variant="caption" className={numericClassName}>
                          {UI_TEXT.PROGRESS}: {percent.toFixed(0)}%
                        </Text>
                        {achieved ? (
                          <Chip as="span" tone="success" className={cn(pulsing && "motion-goal-pulse")}>
                            {UI_TEXT.GOAL_COMPLETE_BADGE}
                          </Chip>
                        ) : null}
                      </Stack>

                      {paceLabel && !achieved ? (
                        <Text variant="caption" className={numericClassName}>
                          {paceLabel}
                        </Text>
                      ) : null}

                      {!achieved ? (
                        <Stack spacing={1.5} className="border-t border-outline-variant/40 pt-3">
                          <Text variant="label">{UI_TEXT.GOAL_ADD_SAVED}</Text>
                          <Stack direction="row" spacing={1} flexWrap="wrap">
                            {GOAL_QUICK_DEPOSIT_AMOUNTS.map((amount) => (
                              <Chip
                                key={amount}
                                tone="neutral"
                                disabled={depositBusy}
                                onClick={() => quickDeposit(g, amount)}
                                className={numericClassName}
                                aria-label={UI_TEXT.GOAL_QUICK_DEPOSIT_ARIA.replace(
                                  "{amount}",
                                  `${CURRENCY_SYMBOL}${formatCurrency(amount)}`,
                                )}
                              >
                                +{CURRENCY_SYMBOL}
                                {formatCurrency(amount)}
                              </Chip>
                            ))}
                            <Chip
                              tone="neutral"
                              disabled={depositBusy}
                              onClick={() => openEdit(g)}
                              className="!border-dashed"
                            >
                              {UI_TEXT.GOAL_QUICK_DEPOSIT_CUSTOM}
                            </Chip>
                          </Stack>
                        </Stack>
                      ) : null}
                    </Stack>
                  </SurfaceCard>
                </DsGridItem>
              );
            })}
          </DsGrid>
        )}
      </Section>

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
    </PageShell>
  );
}
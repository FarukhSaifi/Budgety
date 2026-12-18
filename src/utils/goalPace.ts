import type { Goal } from "@/types";

/** Whole months remaining until target date (minimum 1) for monthly savings pace. */
export function monthsUntilGoalTarget(targetDateIso: string, from = new Date()): number {
  const target = new Date(targetDateIso);
  if (Number.isNaN(target.getTime())) return 1;
  const months =
    (target.getFullYear() - from.getFullYear()) * 12 + (target.getMonth() - from.getMonth());
  if (target.getDate() < from.getDate()) {
    return Math.max(1, months);
  }
  return Math.max(1, months + 1);
}

/** Monthly amount needed to reach the goal by target date; null when already complete. */
export function goalMonthlyPaceAmount(goal: Goal): number | null {
  const remaining = Math.max(0, (goal.targetAmount || 0) - (goal.savedAmount || 0));
  if (remaining <= 0) return null;
  return remaining / monthsUntilGoalTarget(goal.targetDate);
}
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import Link from "next/link";

import { DESIGN_SYSTEM_UI, ONBOARDING_DISMISS_STORAGE_PREFIX } from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { Button } from "@common";

import { Text } from "@ui";

import { CheckCircleIcon, CloseIcon } from "@components/icons";
import { useAddTransaction } from "@components/shell/AddTransactionProvider";

import { useAppNavigation } from "@hooks/useAppNavigation";
import { cn } from "@utils/cn";

export interface GettingStartedCardProps {
  userId: string | undefined;
  transactionCount: number;
  budgetCount: number;
  billCount: number;
  /** Reserve height while auth or priority dashboard data is still loading. */
  booting?: boolean;
  onOpenBudget?: () => void;
  onOpenBill?: () => void;
  className?: string;
}

function readDismissed(uid: string | undefined): boolean {
  if (!uid || typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(`${ONBOARDING_DISMISS_STORAGE_PREFIX}${uid}`) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(uid: string): void {
  try {
    window.localStorage.setItem(`${ONBOARDING_DISMISS_STORAGE_PREFIX}${uid}`, "1");
  } catch {
    // ignore
  }
}

export function GettingStartedCard({
  userId,
  transactionCount,
  budgetCount,
  billCount,
  booting = false,
  onOpenBudget,
  onOpenBill,
  className,
}: GettingStartedCardProps) {
  const { openAdd } = useAddTransaction();
  const navigateToTab = useAppNavigation();
  const [dismissed, setDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    setDismissed(readDismissed(userId));
  }, [userId]);

  const steps = useMemo(
    () => [
      {
        id: "account",
        label: DESIGN_SYSTEM_UI.GETTING_STARTED_STEP_ACCOUNT,
        done: true,
      },
      {
        id: "transactions",
        label: DESIGN_SYSTEM_UI.GETTING_STARTED_STEP_TRANSACTIONS,
        done: transactionCount > 0,
      },
      {
        id: "budget",
        label: DESIGN_SYSTEM_UI.GETTING_STARTED_STEP_BUDGET,
        done: budgetCount > 0,
      },
      {
        id: "bill",
        label: DESIGN_SYSTEM_UI.GETTING_STARTED_STEP_BILL,
        done: billCount > 0,
      },
    ],
    [billCount, budgetCount, transactionCount],
  );

  const completed = steps.filter((s) => s.done).length;
  const progressPct = Math.round((completed / steps.length) * 100);

  const dismiss = useCallback(() => {
    if (userId) writeDismissed(userId);
    setDismissed(true);
  }, [userId]);

  /**
   * Wait until auth/data hydrate and localStorage dismiss is known.
   * Showing an incomplete card while counts are still 0, then collapsing when
   * data arrives, is the main home layout jump.
   */
  if (booting || dismissed === null || !userId) return null;
  if (dismissed) return null;
  if (transactionCount > 0 && budgetCount > 0 && billCount > 0) return null;

  return (
    <section
      className={cn(
        "rounded-lg border border-primary-main/20 bg-gradient-to-br from-primary-soft/40 via-card to-card p-card-pad shadow-card",
        className,
      )}
      aria-labelledby="getting-started-heading"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <Text
            id="getting-started-heading"
            component="h2"
            variant="body"
            className="!text-sm !font-semibold md:!text-sm"
          >
            {DESIGN_SYSTEM_UI.GETTING_STARTED_TITLE}
          </Text>
          <p className="mt-1 text-xs text-on-surface-variant">
            {progressPct}% complete · {completed}/{steps.length} steps
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-low"
          aria-label={DESIGN_SYSTEM_UI.GETTING_STARTED_DISMISS}
        >
          <CloseIcon className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div
        className="mb-4 h-2 overflow-hidden rounded-full bg-surface-container"
        role="progressbar"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={DESIGN_SYSTEM_UI.GETTING_STARTED_TITLE}
      >
        <div
          className="h-full rounded-full bg-primary-main transition-[width] duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <ol className="space-y-3">
        {steps.map((step) => (
          <li key={step.id} className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                step.done ? "bg-income-soft text-income" : "bg-surface-container text-on-surface-variant",
              )}
              aria-hidden
            >
              {step.done ? <CheckCircleIcon className="h-4 w-4" /> : "·"}
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("text-sm font-medium", step.done ? "text-on-surface-variant" : "text-brand-deep")}>
                {step.label}
              </p>
              {step.id === "transactions" && !step.done ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => navigateToTab("profile")}>
                    {DESIGN_SYSTEM_UI.GETTING_STARTED_CONNECT_GMAIL}
                  </Button>
                  <Link
                    href={APP_ROUTES.transactionsImport}
                    className="inline-flex min-h-9 items-center rounded-lg border border-outline-variant/60 bg-card px-3 text-xs font-semibold text-brand-deep"
                  >
                    {DESIGN_SYSTEM_UI.GETTING_STARTED_UPLOAD}
                  </Link>
                  <Button size="sm" onClick={openAdd}>
                    {DESIGN_SYSTEM_UI.GETTING_STARTED_ADD_MANUAL}
                  </Button>
                </div>
              ) : null}
              {step.id === "budget" && !step.done ? (
                <div className="mt-2">
                  <Button
                    size="sm"
                    onClick={() => (onOpenBudget ? onOpenBudget() : navigateToTab("budgets"))}
                  >
                    {DESIGN_SYSTEM_UI.GETTING_STARTED_SET_BUDGET}
                  </Button>
                </div>
              ) : null}
              {step.id === "bill" && !step.done ? (
                <div className="mt-2">
                  <Button
                    size="sm"
                    onClick={() => (onOpenBill ? onOpenBill() : navigateToTab("bills"))}
                  >
                    {DESIGN_SYSTEM_UI.GETTING_STARTED_ADD_BILL}
                  </Button>
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
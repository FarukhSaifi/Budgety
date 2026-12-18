"use client";

import { DESIGN_SYSTEM_UI, RESPONSIVE, SHELL_LAYOUT, UI_TEXT } from "@constants";

import { Button, ThemeToggleIconButton } from "@common";

import { AskBudgetyTrigger } from "@components/features/chat/AskBudgetyTrigger";
import { AddIcon } from "@components/icons";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useAppSelector } from "@store/hooks";
import { selectPeriodTotalExpense, selectPeriodTotalIncome } from "@store/selectors/periodSelectors";
import { cn } from "@utils/cn";

import { useAddTransaction } from "./AddTransactionProvider";
import { TAB_TITLES } from "./navigation";
import { PeriodPicker } from "./PeriodPicker";
import { MobileShellMenuButton } from "./ShellMobileNav";
import { UserMenu } from "./UserMenu";

export function TopBar() {
  const { openAdd } = useAddTransaction();
  const activeTab = useAppSelector((state) => state.ui.activeTab);
  const totalIncome = useAppSelector(selectPeriodTotalIncome);
  const totalExpense = useAppSelector(selectPeriodTotalExpense);
  const { formatCurrency } = useCurrencyFormatter();
  return (
    <header
        className={cn(
          "glass-nav sticky top-0 z-40 border-b border-outline-variant/60",
          SHELL_LAYOUT.TOPBAR_BLOCK_CLASS,
          RESPONSIVE.SAFE_AREA_TOP_CLASS,
        )}
      >
        <div
          className={cn(
            SHELL_LAYOUT.CHROME_INNER_CLASS,
            "flex items-center justify-between gap-3 sm:gap-4 xl:gap-6",
            RESPONSIVE.SAFE_AREA_X_CLASS,
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
            <MobileShellMenuButton />
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight text-brand-deep md:text-2xl xl:text-[1.625rem]">
                {TAB_TITLES[activeTab]}
              </h1>
              <div className="mt-1 md:mt-1.5">
                <PeriodPicker allowRange />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3 md:gap-4 xl:gap-5">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-on-surface-variant">{UI_TEXT.TOTAL_INCOME}</p>
              <p className={cn("text-sm font-semibold tabular-nums text-income")}>+₹{formatCurrency(totalIncome)}</p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-on-surface-variant">{UI_TEXT.TOTAL_EXPENSES}</p>
              <p className={cn("text-sm font-semibold tabular-nums text-expense")}>-₹{formatCurrency(totalExpense)}</p>
            </div>
            <AskBudgetyTrigger className="md:hidden" compact />
            <Button
              size="md"
              className="hidden md:inline-flex"
              onClick={openAdd}
              leftIcon={<AddIcon className="h-4 w-4" />}
              aria-keyshortcuts="n"
            >
              {DESIGN_SYSTEM_UI.ADD_TRANSACTION_SHORT}
            </Button>
            <ThemeToggleIconButton className="hidden sm:inline-flex" />
            <UserMenu />
          </div>
        </div>
    </header>
  );
}

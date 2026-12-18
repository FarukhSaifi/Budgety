"use client";

import { CURRENCY_SYMBOL, DESIGN_SYSTEM_UI, SHELL_LAYOUT, UI_TEXT } from "@constants";

import { Button, ThemeToggleIconButton } from "@common";

import { Stack, Text } from "@ui";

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

/**
 * Compact sticky chrome — one row, ~56px desktop: title · period · summary · actions.
 */
export function TopBar() {
  const { openAdd } = useAddTransaction();
  const activeTab = useAppSelector((state) => state.ui.activeTab);
  const totalIncome = useAppSelector(selectPeriodTotalIncome);
  const totalExpense = useAppSelector(selectPeriodTotalExpense);
  const { formatCurrency } = useCurrencyFormatter();

  return (
    <header
      className={cn(
        "glass-nav sticky top-0 z-40 border-b border-outline-variant/35",
        "pt-[max(0.375rem,env(safe-area-inset-top,0px))] pb-2",
      )}
    >
      <div
        className={cn(
          SHELL_LAYOUT.CHROME_INNER_CLASS,
          "flex h-11 max-h-11 items-center justify-between gap-2 md:gap-3",
        )}
      >
        <Stack direction="row" spacing={1.25} alignItems="center" className="min-w-0 flex-1">
          <MobileShellMenuButton />
          <Text
            variant="title"
            component="h1"
            truncate
            className="max-w-[38vw] shrink-0 sm:max-w-[12rem] md:max-w-none"
          >
            {TAB_TITLES[activeTab]}
          </Text>
          <span aria-hidden className="hidden h-3.5 w-px shrink-0 bg-outline-variant/50 md:block" />
          <PeriodPicker variant="chip" allowRange compact className="min-w-0 shrink" />
        </Stack>

        <Stack direction="row" spacing={0.75} alignItems="center" className="shrink-0">
          <div
            className="hidden items-center gap-2 rounded-full border border-outline-variant/40 bg-card/80 px-2 py-1 lg:flex"
            aria-label={DESIGN_SYSTEM_UI.SUMMARY_STRIP}
          >
            <Stack spacing={0} className="min-w-0 px-1.5">
              <Text variant="caption" className="!text-[10px] !font-semibold !uppercase !tracking-wide">
                {UI_TEXT.TOTAL_INCOME}
              </Text>
              <Text variant="amount" color="income" className="!text-xs !leading-none">
                {UI_TEXT.INCOME_SYMBOL}
                {CURRENCY_SYMBOL}
                {formatCurrency(totalIncome)}
              </Text>
            </Stack>
            <span aria-hidden className="h-6 w-px shrink-0 bg-outline-variant/40" />
            <Stack spacing={0} className="min-w-0 px-1.5">
              <Text variant="caption" className="!text-[10px] !font-semibold !uppercase !tracking-wide">
                {UI_TEXT.TOTAL_EXPENSES}
              </Text>
              <Text variant="amount" color="expense" className="!text-xs !leading-none">
                {UI_TEXT.EXPENSE_SYMBOL}
                {CURRENCY_SYMBOL}
                {formatCurrency(totalExpense)}
              </Text>
            </Stack>
          </div>

          <AskBudgetyTrigger className="hidden sm:inline-flex" compact />
          <Button
            size="sm"
            className={cn("hidden md:inline-flex", SHELL_LAYOUT.PRIMARY_CTA_BTN_CLASS)}
            onClick={openAdd}
            leftIcon={<AddIcon className={SHELL_LAYOUT.PRIMARY_CTA_BTN_ICON_CLASS} />}
            aria-label={UI_TEXT.ADD_TRANSACTION}
            aria-keyshortcuts="n"
          >
            {UI_TEXT.ADD_TRANSACTION}
          </Button>
          <ThemeToggleIconButton className="hidden sm:inline-flex" />
          <UserMenu />
        </Stack>
      </div>
    </header>
  );
}
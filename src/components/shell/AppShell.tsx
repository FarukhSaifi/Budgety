"use client";

import { useMemo, type ReactNode } from "react";

import { usePathname } from "next/navigation";

import { DESIGN_SYSTEM_UI, ERROR_MESSAGES, RESPONSIVE, SHELL_LAYOUT, UI_TEXT } from "@constants";

import { Button, ErrorBoundary } from "@common";

import { AskBudgetyWidget } from "@components/features/chat/AskBudgetyWidget";
import { GmailAutoSyncBanner } from "@components/features/transactions/GmailAutoSyncBanner";
import { AddTransactionProvider } from "@components/shell/AddTransactionProvider";

import { useSyncActiveTabFromPath } from "@hooks/useAppNavigation";
import { useGmailAutoSync } from "@hooks/useGmailAutoSync";
import { useAppSelector } from "@store/hooks";
import { selectPeriodTotalExpense } from "@store/selectors/periodSelectors";
import { cn } from "@utils/cn";

import { BottomNav } from "./BottomNav";
import { SELF_HEADER_TABS } from "./navigation";
import { ShellMobileNavProvider } from "./ShellMobileNav";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export interface AppShellProps {
  children: ReactNode;
}

/**
 * Authenticated app chrome: sidebar, top bar, bottom nav + FAB.
 * Route pages render as `children` inside `<main>`.
 */
export function AppShell({ children }: AppShellProps) {
  useSyncActiveTabFromPath();
  const { autoSyncing } = useGmailAutoSync();

  const pathname = usePathname();
  const activeTab = useAppSelector((state) => state.ui.activeTab);
  const budgets = useAppSelector((s) => s.budgets.items);
  const totalExpense = useAppSelector(selectPeriodTotalExpense);
  const budgetLimit = useMemo(
    () => budgets.filter((b) => b.period === "monthly").reduce((sum, b) => sum + (b.limitAmount || 0), 0),
    [budgets],
  );

  const budgetPct = budgetLimit > 0 ? (totalExpense / budgetLimit) * 100 : null;

  const isImportPage = Boolean(pathname?.startsWith("/transactions/import"));
  const hideTopBarMobile = SELF_HEADER_TABS.includes(activeTab) || isImportPage;
  const hideTopBarDesktop = isImportPage;

  return (
    <ShellMobileNavProvider>
      <AddTransactionProvider budgetPct={budgetPct}>
        <div className="min-h-screen bg-surface">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-[calc(0.75rem+env(safe-area-inset-top,0px))] focus:z-1200 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-lg focus:bg-primary-light focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-elevated"
          >
            {DESIGN_SYSTEM_UI.SKIP_TO_MAIN_CONTENT}
          </a>
          <Sidebar />
          <div className={cn("flex min-h-screen flex-col", SHELL_LAYOUT.MAIN_OFFSET_CLASS)}>
            <div
              className={cn(
                hideTopBarMobile && SHELL_LAYOUT.DESKTOP_CHROME_ONLY_CLASS,
                hideTopBarDesktop && "md:hidden",
              )}
            >
              <TopBar />
            </div>
            <main
              id="main-content"
              tabIndex={-1}
              className={cn(
                "mx-auto w-full max-w-page flex-1 pt-3 outline-none md:pt-5 xl:pt-6",
                SHELL_LAYOUT.PAGE_PADDING_X_CLASS,
                RESPONSIVE.MOBILE_MAIN_PADDING_BOTTOM_CLASS,
                RESPONSIVE.SAFE_AREA_X_CLASS,
                "md:pb-8 xl:pb-10",
                hideTopBarMobile && RESPONSIVE.SAFE_AREA_TOP_CLASS,
                isImportPage && "max-w-none px-0 md:px-0 lg:px-0 xl:px-0",
              )}
            >
              <ErrorBoundary
                scoped
                fallback={
                  <div className="rounded-card border border-outline-variant/60 bg-card p-6 text-center shadow-card">
                    <p className="text-sm font-semibold text-brand-deep">{ERROR_MESSAGES.BOUNDARY_SECTION_FALLBACK}</p>
                    <Button className="mt-4" size="sm" onClick={() => window.location.reload()}>
                      {UI_TEXT.TRY_AGAIN}
                    </Button>
                  </div>
                }
              >
                {children}
              </ErrorBoundary>
            </main>
          </div>
          <BottomNav />
          <GmailAutoSyncBanner active={autoSyncing} />
          <AskBudgetyWidget />
        </div>
      </AddTransactionProvider>
    </ShellMobileNavProvider>
  );
}

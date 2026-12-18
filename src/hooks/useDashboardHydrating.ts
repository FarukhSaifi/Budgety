import { useAppSelector } from "@store/hooks";

/**
 * True while auth or dashboard-critical collections are not ready.
 * Includes bills so Planning & obligations does not jump when the secondary fetch lands.
 */
export function useDashboardHydrating(): boolean {
  const initialized = useAppSelector((s) => s.auth.initialized);
  const authLoading = useAppSelector((s) => s.auth.loading);
  const uid = useAppSelector((s) => s.auth.user?.uid);
  const txStatus = useAppSelector((s) => s.transactions.status);
  const budgetStatus = useAppSelector((s) => s.budgets.status);
  const billStatus = useAppSelector((s) => s.bills.status);

  if (!initialized || authLoading) return true;
  /** Keep skeletons through the brief signed-out redirect tick — avoid empty dashboard flash. */
  if (!uid) return true;

  return (
    txStatus === "idle" ||
    txStatus === "loading" ||
    budgetStatus === "idle" ||
    budgetStatus === "loading" ||
    billStatus === "idle" ||
    billStatus === "loading"
  );
}
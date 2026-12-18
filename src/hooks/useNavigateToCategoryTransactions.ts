"use client";

import { useCallback } from "react";

import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppDispatch } from "@store/hooks";
import { setSelectedCategory, setTypeFilter } from "@store/slices/uiSlice";

/**
 * Navigate to Transactions with expense filter + category pre-selected (chart drill-down).
 */
export function useNavigateToCategoryTransactions() {
  const navigateToTab = useAppNavigation();
  const dispatch = useAppDispatch();

  return useCallback(
    (category: string) => {
      const name = category.trim();
      if (!name) return;
      dispatch(setTypeFilter("expense"));
      dispatch(setSelectedCategory(name));
      navigateToTab("transactions");
    },
    [dispatch, navigateToTab],
  );
}
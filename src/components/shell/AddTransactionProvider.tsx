"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { AddTransactionSheet } from "@components/mobile/AddTransactionSheet";
import { TransactionModal } from "@components/screens/transactions/TransactionModal";

import { useMediaMinWidth } from "@hooks/useMediaMinWidth";

type AddTransactionContextValue = {
  openAdd: () => void;
};

const AddTransactionContext = createContext<AddTransactionContextValue | null>(null);

export function useAddTransaction(): AddTransactionContextValue {
  const ctx = useContext(AddTransactionContext);
  if (!ctx) {
    throw new Error("useAddTransaction must be used within AddTransactionProvider");
  }
  return ctx;
}

export interface AddTransactionProviderProps {
  children: ReactNode;
  budgetPct?: number | null;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

/** Global add-transaction entry: sheet on mobile, modal on desktop + `n` shortcut. */
export function AddTransactionProvider({ children, budgetPct }: AddTransactionProviderProps) {
  const isDesktop = useMediaMinWidth();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const openAdd = useCallback(() => {
    if (isDesktop) setModalOpen(true);
    else setSheetOpen(true);
  }, [isDesktop]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() !== "n") return;
      if (isTypingTarget(e.target)) return;
      e.preventDefault();
      openAdd();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openAdd]);

  const value = useMemo(() => ({ openAdd }), [openAdd]);

  return (
    <AddTransactionContext.Provider value={value}>
      {children}
      <AddTransactionSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        budgetPct={budgetPct}
      />
      <TransactionModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </AddTransactionContext.Provider>
  );
}
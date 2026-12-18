"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { v4 as uuidv4 } from "uuid";

import {
  CURRENCY_SYMBOL,
  DESIGN_SYSTEM_UI,
  ERROR_MESSAGES,
  MODAL,
  NUMBER_FORMAT,
  RESPONSIVE,
  TRANSACTION_TYPES,
  UI_TEXT,
} from "@constants";

import { PAYMENT_MODES_LIST } from "@constants/firestore";

import { CategoryPicker } from "@common";

import { BudgetyDatePicker } from "@ui";

import { CloseIcon } from "@components/icons";

import { toStorageDate } from "@hooks/useDateFormatter";
import { useFocusTrap } from "@hooks/useFocusTrap";
import { useResetOnOpen } from "@hooks/useResetOnOpen";
import { useSheetSwipeDismiss } from "@hooks/useSheetSwipeDismiss";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { addTransaction, updateTransaction } from "@store/slices/transactionsSlice";
import { applyCategorizationRules } from "@utils/applyCategorizationRules";
import { cn } from "@utils/cn";
import { todayStorage } from "@utils/dateUtils";
import { readLastPaymentMode, writeLastPaymentMode } from "@utils/lastPaymentMode";
import { showError, showSuccess } from "@utils/toast";

import type { PaymentMode, Transaction, TransactionType } from "@/types";

import { AlertBanner } from "./AlertBanner";
import { FilterPills } from "./FilterPills";
import { NumericKeypad } from "./NumericKeypad";

type SheetType = "income" | "expense";

const SHEET_TYPE_OPTIONS = [
  { value: "income" as const, label: UI_TEXT.INCOME, tone: "income" as const },
  { value: "expense" as const, label: UI_TEXT.EXPENSE, tone: "expense" as const },
];

export interface AddTransactionSheetProps {
  open: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
  budgetPct?: number | null;
}

export function AddTransactionSheet({ open, onClose, transaction, budgetPct }: AddTransactionSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const grabberRef = useRef<HTMLButtonElement>(null);
  useFocusTrap(panelRef, open);
  useSheetSwipeDismiss(grabberRef, onClose, { enabled: open });

  const dispatch = useAppDispatch();
  const userId = useAppSelector((s) => s.auth.user?.uid);
  const rules = useAppSelector((s) => s.rules.items);

  const [sheetType, setSheetType] = useState<SheetType>("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(todayStorage);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(() => readLastPaymentMode());
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [categoryInputActive, setCategoryInputActive] = useState(false);
  const [descriptionFocused, setDescriptionFocused] = useState(false);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [paymentTouched, setPaymentTouched] = useState(false);

  const isEdit = Boolean(transaction);

  useResetOnOpen(open, transaction?.id, () => {
    setAlertDismissed(false);
    setCategoryInputActive(false);
    setDescriptionFocused(false);
    setCategoryTouched(false);
    setPaymentTouched(false);
    if (transaction) {
      setSheetType(transaction.type === TRANSACTION_TYPES.INCOME ? "income" : "expense");
      setAmount(String(transaction.amount ?? ""));
      setDescription(transaction.title ?? transaction.description ?? "");
      setCategory(transaction.category ?? "");
      setDate(toStorageDate(transaction.date) || todayStorage());
      setPaymentMode(transaction.paymentMode ?? readLastPaymentMode());
    } else {
      setSheetType("expense");
      setAmount("");
      setDescription("");
      setCategory("");
      setDate(todayStorage());
      setPaymentMode(readLastPaymentMode());
    }
  });

  const txType: TransactionType =
    sheetType === "income" ? TRANSACTION_TYPES.INCOME : TRANSACTION_TYPES.EXPENSE;

  const showKeypad = !descriptionFocused && !categoryInputActive;

  const applyRulesFromDescription = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const ruled = applyCategorizationRules(trimmed, txType, rules);
      if (!ruled) return;
      if (!categoryTouched && ruled.category) setCategory(ruled.category);
      if (!paymentTouched && ruled.paymentMode) setPaymentMode(ruled.paymentMode as PaymentMode);
    },
    [categoryTouched, paymentTouched, rules, txType],
  );

  useEffect(() => {
    if (!open) return undefined;
    const handle = window.setTimeout(() => applyRulesFromDescription(description), 150);
    return () => window.clearTimeout(handle);
  }, [applyRulesFromDescription, description, open]);

  const displayAmount = useMemo(() => {
    const n = Number(amount);
    if (!amount || Number.isNaN(n)) return `${CURRENCY_SYMBOL}0.00`;
    return `${CURRENCY_SYMBOL}${n.toLocaleString("en-IN", {
      minimumFractionDigits: NUMBER_FORMAT.DECIMAL_PLACES,
      maximumFractionDigits: NUMBER_FORMAT.DECIMAL_PLACES,
    })}`;
  }, [amount]);

  const appendDigit = (digit: string) => {
    setAmount((prev) => {
      if (prev.includes(".") && prev.split(".")[1]?.length >= 2) return prev;
      if (prev === "0") return digit;
      return `${prev}${digit}`;
    });
  };

  const appendDecimal = () => {
    setAmount((prev) => (prev.includes(".") ? prev : `${prev || "0"}.`));
  };

  const backspace = () => {
    setAmount((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (descriptionFocused || categoryInputActive) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === "." || e.key === ",") {
        e.preventDefault();
        appendDecimal();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [categoryInputActive, descriptionFocused, onClose, open]);

  const handleSubmit = async () => {
    if (!userId) return;
    const value = Number(amount);
    if (!description.trim() || !category) {
      showError(UI_TEXT.PLEASE_FILL_ALL_FIELDS);
      return;
    }
    if (!value || value <= 0) {
      showError(UI_TEXT.AMOUNT_MUST_BE_GREATER_THAN_ZERO);
      return;
    }

    setSubmitting(true);
    const storageDate = toStorageDate(date) || todayStorage();
    try {
      if (isEdit && transaction) {
        await dispatch(
          updateTransaction({
            id: transaction.id,
            userId,
            patch: {
              title: description.trim(),
              description: description.trim(),
              amount: value,
              type: txType,
              category,
              paymentMode,
              mode: paymentMode,
              date: storageDate,
            },
          }),
        ).unwrap();
        showSuccess(UI_TEXT.SUCCESS_TRANSACTION_UPDATED);
      } else {
        const newTransaction: Transaction = {
          id: uuidv4(),
          userId,
          title: description.trim(),
          description: description.trim(),
          amount: value,
          type: txType,
          category,
          paymentMode,
          mode: paymentMode,
          date: storageDate,
          isRecurring: false,
          createdAt: new Date().toISOString(),
          imported: false,
        };
        await dispatch(addTransaction(newTransaction)).unwrap();
        showSuccess(UI_TEXT.SUCCESS_TRANSACTION_ADDED);
      }
      writeLastPaymentMode(paymentMode);
      onClose();
    } catch {
      showError(ERROR_MESSAGES.SAVE_FAILED);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1100] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm dark:bg-black/65" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-tx-sheet-title"
        className={cn(
          "relative flex w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-surface shadow-elevated sm:rounded-[28px]",
          MODAL.SHEET_MAX_HEIGHT_CLASS,
        )}
      >
        <div className="relative flex shrink-0 items-center justify-between gap-2 border-b border-outline-variant/40 px-3 py-2 max-sm:pt-1">
          <button
            ref={grabberRef}
            type="button"
            onClick={onClose}
            className={cn(
              "absolute left-1/2 top-1.5 inline-flex -translate-x-1/2 touch-none flex-col items-center justify-center sm:hidden",
              RESPONSIVE.TOUCH_TARGET_CLASS,
            )}
            aria-label={DESIGN_SYSTEM_UI.CLOSE_SHEET}
          >
            <span className="h-1 w-10 rounded-full bg-outline-variant" aria-hidden />
          </button>
          <h2 id="add-tx-sheet-title" className="min-w-0 flex-1 text-center text-base font-bold text-brand-deep">
            {isEdit ? UI_TEXT.EDIT_TRANSACTION : UI_TEXT.ADD_TRANSACTION}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-low"
            aria-label={DESIGN_SYSTEM_UI.CLOSE_SHEET}
          >
            <CloseIcon className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-6 pt-3">
          <FilterPills
            ariaLabel={UI_TEXT.TYPE_LABEL}
            value={sheetType}
            onChange={(next) => {
              setSheetType(next);
              setCategory("");
              setCategoryTouched(false);
            }}
            options={SHEET_TYPE_OPTIONS}
          />

          {budgetPct != null && budgetPct >= 50 && !alertDismissed && (
            <AlertBanner
              tone="info"
              title={UI_TEXT.BUDGET_ALERT}
              message={`You've spent ${Math.round(budgetPct)}% of your monthly budget`}
              onDismiss={() => setAlertDismissed(true)}
            />
          )}

          <button
            type="button"
            onClick={() => {
              setDescriptionFocused(false);
              setCategoryInputActive(false);
            }}
            className="w-full text-center"
          >
            <p className="text-sm text-on-surface-variant">{UI_TEXT.AMOUNT_PLACEHOLDER}</p>
            <p className="mt-1 text-4xl font-bold tracking-tight text-brand-deep">{displayAmount}</p>
          </button>

          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onFocus={() => setDescriptionFocused(true)}
            onBlur={() => {
              setDescriptionFocused(false);
              applyRulesFromDescription(description);
            }}
            placeholder={UI_TEXT.DESCRIPTION_PLACEHOLDER}
            aria-label={UI_TEXT.DESCRIPTION}
            className="w-full rounded-2xl border border-outline-variant bg-card px-4 py-3 text-sm text-brand-deep placeholder:text-outline focus:border-primary-main focus:outline-none focus:ring-2 focus:ring-primary-main/20"
          />

          <CategoryPicker
            value={category}
            onChange={(next) => {
              setCategoryTouched(true);
              setCategory(next);
            }}
            type={txType}
            titleHint={description}
            amountHint={Number(amount) || undefined}
            showAiSuggest={Boolean(description.trim())}
            onAuxiliaryInputActive={setCategoryInputActive}
            selectClassName="[&>button]:rounded-2xl [&>button]:border-outline-variant [&>button]:px-4 [&>button]:py-3"
          />

          <BudgetyDatePicker
            value={date}
            onChange={(next) => setDate(next ?? date)}
            label={UI_TEXT.DATE}
            views={["year", "month", "day"]}
            slotProps={{ textField: { size: "small", fullWidth: true } }}
          />

          <div role="radiogroup" aria-label={UI_TEXT.MODE_LABEL} className="flex flex-wrap gap-2">
            {PAYMENT_MODES_LIST.map((mode) => {
              const active = paymentMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setPaymentTouched(true);
                    setPaymentMode(mode);
                  }}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--focus-ring) focus-visible:ring-offset-1",
                    active
                      ? "bg-primary-light text-white shadow-sm"
                      : "bg-surface-low text-on-surface-variant ring-1 ring-outline-variant/70 hover:text-brand-deep",
                  )}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          {showKeypad ? (
            <NumericKeypad onDigit={appendDigit} onDecimal={appendDecimal} onBackspace={backspace} />
          ) : null}

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="w-full rounded-2xl bg-primary-main py-4 text-base font-semibold text-white shadow-elevated transition-opacity disabled:opacity-60"
          >
            {isEdit ? UI_TEXT.SAVE : UI_TEXT.ADD_TRANSACTION}
          </button>
        </div>
      </div>
    </div>
  );
}
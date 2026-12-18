"use client";

import { memo, useState } from "react";


import {
  CURRENCY_SYMBOL,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  NUMBER_FORMAT,
  RESPONSIVE,
  TRANSACTION_TYPES,
  UI_TEXT,
} from "@constants";

import { PAYMENT_MODES_LIST } from "@constants/firestore";

import { CategoryPicker, Button } from "@common";

import { BudgetyDatePicker } from "@ui";


import { CheckCircleIcon, WarningIcon } from "@components/icons";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { toStorageDate } from "@hooks/useDateFormatter";
import { cn } from "@utils/cn";
import { parseDate } from "@utils/dateUtils";
import type { DuplicateReason } from "@utils/duplicateDetection";
import { stagingRowNeedsReview } from "@utils/importHelpers";

import type { PaymentMode, TransactionType } from "@/types";

import type { ImportPreviewRowProps } from "./ImportPreviewRow.types";

export type { ImportPreviewRowProps, StagingRowPatch } from "./ImportPreviewRow.types";

function formatPreviewDate(date: string): string {
  const d = parseDate(date);
  if (!d) return date || "";
  return d.format("MMM D, YYYY");
}

function duplicateReasonLabel(reason?: DuplicateReason | null): string {
  if (reason === "exists_in_database") return UI_TEXT.IMPORT_DUPLICATE_IN_ACCOUNT;
  if (reason === "duplicate_in_batch") return UI_TEXT.IMPORT_DUPLICATE_IN_FILE;
  return UI_TEXT.IMPORT_DUPLICATE_BADGE;
}

const fieldClassName = `min-h-11 w-full rounded-lg border border-outline-variant bg-surface-low px-3 ${RESPONSIVE.INPUT_TEXT_MOBILE_CLASS} text-brand-deep outline-none ring-primary-main/30 focus:ring-2`;

function ImportPreviewRowInner({
  row,
  isDuplicate,
  duplicateReason,
  variant,
  onToggle,
  onRowChange,
}: ImportPreviewRowProps) {
  const { formatCurrency } = useCurrencyFormatter();
  const [editing, setEditing] = useState(false);
  const isIncome = row.type === TRANSACTION_TYPES.INCOME;
  const isAiDuplicate = Boolean(row.possibleAiDuplicate) && !isDuplicate;
  const needsFieldsReview = stagingRowNeedsReview(row, false) && !isAiDuplicate;
  const review = needsFieldsReview || isDuplicate || isAiDuplicate;
  const prettyDate = formatPreviewDate(row.date);
  const titleHint = String(row.title || "").trim();
  const showAi =
    Boolean(titleHint) &&
    (needsFieldsReview ||
      !row.category ||
      row.category === EXPENSE_CATEGORIES.OTHER ||
      row.category === INCOME_CATEGORIES.OTHER);

  const amountLabel = `${isIncome ? UI_TEXT.INCOME_SYMBOL : UI_TEXT.EXPENSE_SYMBOL}${CURRENCY_SYMBOL}${formatCurrency(
    Math.abs(row.amount),
    {
      minimumFractionDigits: NUMBER_FORMAT.DECIMAL_PLACES,
      maximumFractionDigits: NUMBER_FORMAT.DECIMAL_PLACES,
    },
  )}`;

  const modeLabel = row.paymentMode || "";
  const subtitle = isDuplicate
    ? [modeLabel, duplicateReasonLabel(duplicateReason)].filter(Boolean).join(" · ")
    : isAiDuplicate
      ? [modeLabel, row.aiDuplicateReason || UI_TEXT.IMPORT_AI_DUPLICATE_BADGE].filter(Boolean).join(" · ")
      : !row.category || !titleHint
        ? [modeLabel, UI_TEXT.IMPORT_MISSING_REFERENCE].filter(Boolean).join(" · ")
        : modeLabel || (isIncome ? UI_TEXT.INCOME : UI_TEXT.EXPENSE);

  const statusBadge = isDuplicate ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-warning">
      <WarningIcon className="h-3 w-3" aria-hidden />
      {UI_TEXT.IMPORT_STATUS_DUPLICATE}
    </span>
  ) : isAiDuplicate ? (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-info-soft px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-info"
      title={row.aiDuplicateReason || UI_TEXT.IMPORT_AI_DUPLICATE_BADGE}
    >
      <WarningIcon className="h-3 w-3" aria-hidden />
      {UI_TEXT.IMPORT_AI_DUPLICATE_BADGE}
    </span>
  ) : needsFieldsReview ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-warning">
      <WarningIcon className="h-3 w-3" aria-hidden />
      {UI_TEXT.IMPORT_STATUS_REVIEW}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-income">
      <CheckCircleIcon className="h-3 w-3" aria-hidden />
      {UI_TEXT.IMPORT_STATUS_VALID}
    </span>
  );

  const categorySelect = (
    <CategoryPicker
      value={row.category || ""}
      onChange={(category) => onRowChange(row.key, { category })}
      type={row.type}
      titleHint={titleHint}
      amountHint={Number(row.amount) || undefined}
      showAiSuggest={showAi}
      compact
      placeholder={UI_TEXT.IMPORT_SELECT_CATEGORY}
    />
  );

  const typeBadge = (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-semibold ring-1",
        isIncome ? "bg-income-soft text-income ring-income/25" : "bg-expense-soft text-expense ring-expense/25",
      )}
    >
      {isIncome ? UI_TEXT.INCOME : UI_TEXT.EXPENSE}
    </span>
  );

  const editFields = (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <div className="block space-y-1">
        <BudgetyDatePicker
          label={UI_TEXT.IMPORT_EDIT_DATE}
          value={toStorageDate(row.date) || row.date.slice(0, 10) || null}
          views={["year", "month", "day"]}
          onChange={(iso) => {
            if (iso) onRowChange(row.key, { date: iso });
          }}
        />
      </div>
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold text-brand-deep">{UI_TEXT.IMPORT_EDIT_AMOUNT}</span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step={NUMBER_FORMAT.STEP_VALUE}
          value={Number.isFinite(row.amount) ? Math.abs(row.amount) : 0}
          onChange={(e) => onRowChange(row.key, { amount: Math.abs(Number(e.target.value) || 0) })}
          className={fieldClassName}
        />
      </label>
      <label className="block space-y-1 sm:col-span-2">
        <span className="text-[11px] font-semibold text-brand-deep">{UI_TEXT.IMPORT_EDIT_TITLE}</span>
        <input
          type="text"
          value={row.title}
          onChange={(e) => onRowChange(row.key, { title: e.target.value })}
          className={fieldClassName}
          placeholder={UI_TEXT.DESCRIPTION_PLACEHOLDER}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold text-brand-deep">{UI_TEXT.IMPORT_EDIT_TYPE}</span>
        <select
          value={row.type}
          onChange={(e) =>
            onRowChange(row.key, {
              type: e.target.value as TransactionType,
              category: "",
            })
          }
          className={fieldClassName}
        >
          <option value={TRANSACTION_TYPES.EXPENSE}>{UI_TEXT.EXPENSE}</option>
          <option value={TRANSACTION_TYPES.INCOME}>{UI_TEXT.INCOME}</option>
        </select>
      </label>
      <label className="block space-y-1">
        <span className="text-[11px] font-semibold text-brand-deep">{UI_TEXT.IMPORT_EDIT_PAYMENT_MODE}</span>
        <select
          value={row.paymentMode}
          onChange={(e) => onRowChange(row.key, { paymentMode: e.target.value as PaymentMode })}
          className={fieldClassName}
        >
          {PAYMENT_MODES_LIST.map((mode) => (
            <option key={mode} value={mode}>
              {mode}
            </option>
          ))}
        </select>
      </label>
      <div className="space-y-1 sm:col-span-2">
        <span className="text-[11px] font-semibold text-brand-deep">{UI_TEXT.CATEGORY_PLACEHOLDER}</span>
        {categorySelect}
      </div>
    </div>
  );

  const editToggle = (
    <Button
      type="button"
      variant={editing ? "secondary" : "outline"}
      size="sm"
      onClick={() => setEditing((prev) => !prev)}
      aria-expanded={editing}
      aria-label={UI_TEXT.IMPORT_EDIT_ROW_ARIA}
      className="min-h-11 text-xs sm:min-h-8 sm:px-2.5"
    >
      {editing ? UI_TEXT.IMPORT_EDIT_DONE : UI_TEXT.IMPORT_EDIT_ROW}
    </Button>
  );

  if (variant === "card") {
    return (
      <div
        className={cn(
          "rounded-lg border p-3 transition-colors duration-fast ease-standard md:p-4",
          isDuplicate
            ? "border-warning/35 bg-warning-soft/50"
            : isAiDuplicate
              ? "border-info/35 bg-info-soft/50"
              : needsFieldsReview
                ? "border-warning/25 bg-warning-soft/30"
                : row.selected
                  ? "border-outline-variant/60 bg-card"
                  : "border-outline-variant/40 bg-surface-low",
          !row.selected && "opacity-70",
        )}
      >
        <div className="mb-3 flex items-start gap-3">
          <label className={`inline-flex shrink-0 items-center justify-center ${RESPONSIVE.TOUCH_TARGET_CLASS}`}>
            <input
              type="checkbox"
              checked={row.selected}
              disabled={isDuplicate}
              title={isDuplicate ? duplicateReasonLabel(duplicateReason) : undefined}
              onChange={(e) => onToggle(row.key, e.target.checked)}
              className="h-5 w-5 rounded border-outline-variant text-primary-main focus:ring-primary-main/40"
              aria-label={`Select ${titleHint || UI_TEXT.NO_DESCRIPTION}`}
            />
          </label>
          <div className="min-w-0 flex-1 space-y-1.5">
            {!editing ? (
              <>
                <p className="text-xs font-medium tabular-nums text-on-surface-variant">
                  {prettyDate || UI_TEXT.DATE_PLACEHOLDER}
                </p>
                <p className="truncate text-sm font-semibold text-brand-deep">{titleHint || UI_TEXT.NO_DESCRIPTION}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <p className={cn("text-sm font-bold tabular-nums", isIncome ? "text-income" : "text-expense")}>
                    {amountLabel}
                  </p>
                  {typeBadge}
                </div>
                <p
                  className={cn(
                    "text-xs font-medium",
                    isDuplicate
                      ? "text-warning"
                      : isAiDuplicate
                        ? "text-info"
                        : review && !row.category
                          ? "text-warning"
                          : "text-on-surface-variant",
                  )}
                >
                  {subtitle}
                </p>
              </>
            ) : (
              editFields
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            {statusBadge}
            {editToggle}
          </div>
        </div>
        {!editing ? (
          <>
            <label className="mb-1.5 block text-xs font-semibold text-brand-deep">{UI_TEXT.CATEGORY_PLACEHOLDER}</label>
            {categorySelect}
          </>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <tr
        className={cn(
          "group transition-colors duration-fast ease-standard hover:bg-surface-low/80",
          isDuplicate && "bg-warning-soft/45",
          !isDuplicate && isAiDuplicate && "bg-info-soft/45",
          !isDuplicate && !isAiDuplicate && needsFieldsReview && "bg-warning-soft/25",
          !row.selected && "opacity-60",
        )}
      >
        <td className="px-3 py-2.5 text-center">
          <input
            type="checkbox"
            checked={row.selected}
            disabled={isDuplicate}
            title={isDuplicate ? duplicateReasonLabel(duplicateReason) : undefined}
            onChange={(e) => onToggle(row.key, e.target.checked)}
            className="h-4 w-4 rounded border-outline-variant text-primary-main focus:ring-primary-main/40"
            aria-label={`Select ${titleHint || UI_TEXT.NO_DESCRIPTION}`}
          />
        </td>
        <td className="whitespace-nowrap px-3 py-2.5 text-sm tabular-nums text-on-surface-variant">
          {prettyDate || "—"}
        </td>
        <td className="max-w-70 px-3 py-2.5">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold text-brand-deep">{titleHint || UI_TEXT.NO_DESCRIPTION}</p>
              {typeBadge}
            </div>
            <span
              className={cn(
                "truncate text-xs font-medium",
                isDuplicate
                  ? "text-warning"
                  : isAiDuplicate
                    ? "text-info"
                    : review && !row.category
                      ? "text-warning"
                      : "text-on-surface-variant",
              )}
            >
              {subtitle}
            </span>
          </div>
        </td>
        <td className="px-3 py-2.5">{categorySelect}</td>
        <td className="whitespace-nowrap px-3 py-2.5 text-right">
          <p className={cn("text-sm font-bold tabular-nums", isIncome ? "text-income" : "text-expense")}>
            {amountLabel}
          </p>
        </td>
        <td className="px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {statusBadge}
            {editToggle}
          </div>
        </td>
      </tr>
      {editing ? (
        <tr className="motion-disclosure-in bg-surface-low/60">
          <td colSpan={6} className="px-4 py-4">
            {editFields}
          </td>
        </tr>
      ) : null}
    </>
  );
}

const ImportPreviewRow = memo(ImportPreviewRowInner);
export default ImportPreviewRow;

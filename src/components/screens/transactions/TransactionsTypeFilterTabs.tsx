"use client";

import { UI_TEXT } from "@constants";

import { DesktopOnly, MobileOnly, SegmentedTabs } from "@ui";

import type { TransactionFilter } from "@/types";

const TYPE_FILTER_DESKTOP: {
  value: TransactionFilter;
  label: string;
  tone: "brand" | "income" | "expense";
}[] = [
  { value: "all", label: UI_TEXT.ALL, tone: "brand" },
  { value: "income", label: UI_TEXT.INCOME, tone: "income" },
  { value: "expense", label: UI_TEXT.EXPENSE, tone: "expense" },
  { value: "transfer", label: UI_TEXT.TRANSFER, tone: "brand" },
  { value: "card", label: UI_TEXT.CREDIT_CARD, tone: "brand" },
];

const TYPE_FILTER_MOBILE: typeof TYPE_FILTER_DESKTOP = [
  { value: "all", label: UI_TEXT.ALL, tone: "brand" },
  { value: "income", label: UI_TEXT.INCOME, tone: "income" },
  { value: "expense", label: UI_TEXT.EXPENSE, tone: "expense" },
  { value: "transfer", label: UI_TEXT.TRANSFER, tone: "brand" },
  { value: "card", label: UI_TEXT.CREDIT_CARD_SHORT, tone: "brand" },
];

export interface TransactionsTypeFilterTabsProps {
  value: TransactionFilter;
  onChange: (value: TransactionFilter) => void;
}

export function TransactionsTypeFilterTabs({ value, onChange }: TransactionsTypeFilterTabsProps) {
  return (
    <>
      <MobileOnly>
        <SegmentedTabs
          ariaLabel={UI_TEXT.TRANSACTIONS}
          variant="compact"
          value={value}
          onChange={onChange}
          options={TYPE_FILTER_MOBILE}
        />
      </MobileOnly>
      <DesktopOnly>
        <SegmentedTabs
          ariaLabel={UI_TEXT.TRANSACTIONS}
          value={value}
          onChange={onChange}
          options={TYPE_FILTER_DESKTOP}
        />
      </DesktopOnly>
    </>
  );
}
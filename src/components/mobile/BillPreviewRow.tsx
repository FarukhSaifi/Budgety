"use client";

import { createElement } from "react";

import { CURRENCY_SYMBOL, UI_TEXT } from "@constants";

import { Text } from "@ui";

import {
  ElectricBoltIcon,
  MovieIcon,
  ScheduleIcon,
  SubscriptionsIcon,
  WifiIcon,
} from "@components/icons";
import type { IconComponent } from "@components/icons";


import { cn } from "@utils/cn";

import type { Bill } from "@/types";

export interface BillPreviewRowProps {
  bill: Bill;
  formatCurrency: (n: number) => string;
  formatDue: (dueDate: string) => string;
  daysLeft?: number | null;
  onClick?: () => void;
  className?: string;
}

const BILL_ICONS: { match: RegExp; Icon: IconComponent; wrap: string }[] = [
  {
    match: /electric|power|energy|utility/i,
    Icon: ElectricBoltIcon,
    wrap: "bg-amber-50 text-amber-500",
  },
  {
    match: /wifi|internet|broadband|fiber/i,
    Icon: WifiIcon,
    wrap: "bg-sky-50 text-sky-600",
  },
  {
    match: /netflix|spotify|stream|movie|subscription|ott/i,
    Icon: MovieIcon,
    wrap: "bg-violet-50 text-primary-main",
  },
  {
    match: /rent|lease|housing/i,
    Icon: SubscriptionsIcon,
    wrap: "bg-primary-soft text-primary-main",
  },
];

function resolveBillIcon(title: string) {
  const match = BILL_ICONS.find((t) => t.match.test(title));
  if (match) return match;
  return {
    Icon: ScheduleIcon,
    wrap: "bg-primary-soft text-primary-main",
  };
}

export function BillPreviewRow({
  bill,
  formatCurrency,
  formatDue,
  daysLeft,
  onClick,
  className,
}: BillPreviewRowProps) {
  const title = bill.title || bill.name || UI_TEXT.BILLS;
  const billIcon = resolveBillIcon(title);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl bg-card px-3 py-3 text-left shadow-card",
        className,
      )}
    >
      <span
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
          billIcon.wrap,
        )}
      >
        {createElement(billIcon.Icon, { className: "h-5 w-5" })}
      </span>
      <div className="min-w-0 flex-1">
        <Text variant="caption" color="muted" truncate>
          {title}
        </Text>
        <Text variant="caption" color="muted" truncate className="!text-[11px]">
          {UI_TEXT.DUE} {formatDue(bill.dueDate)}
          {daysLeft != null && daysLeft >= 0
            ? ` · ${daysLeft} ${UI_TEXT.DAYS_LEFT}`
            : ""}
        </Text>
      </div>
      <Text variant="body" component="p" className="shrink-0 !text-sm !font-bold tabular-nums">
        {CURRENCY_SYMBOL}
        {formatCurrency(bill.amount)}
      </Text>
    </button>
  );
}

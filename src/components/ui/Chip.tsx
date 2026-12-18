"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

import { ICON_SYSTEM } from "@constants";

import { cn } from "@utils/cn";

export type ChipTone = "neutral" | "brand" | "income" | "expense" | "warning" | "success" | "info";
export type ChipSize = "sm" | "md";

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  tone?: ChipTone;
  size?: ChipSize;
  selected?: boolean;
  /** Render as non-interactive span when no onClick / type=button needed. */
  as?: "button" | "span";
  leftIcon?: ReactNode;
  children: ReactNode;
}

const TONE_CLASSES: Record<ChipTone, string> = {
  neutral: "bg-surface-high text-on-surface-variant",
  brand: "bg-primary-soft text-primary-main",
  income: "bg-income-soft text-income",
  expense: "bg-expense-soft text-expense",
  warning: "bg-warning-soft text-warning",
  success: "bg-success-soft text-success",
  info: "bg-info-soft text-info",
};

const SELECTED_CLASSES: Record<ChipTone, string> = {
  neutral: "ring-1 ring-outline-variant bg-surface-container text-brand-deep",
  brand: "ring-1 ring-primary-main/40 bg-primary-soft text-primary-main",
  income: "ring-1 ring-income/40 bg-income-soft text-income",
  expense: "ring-1 ring-expense/40 bg-expense-soft text-expense",
  warning: "ring-1 ring-warning/40 bg-warning-soft text-warning",
  success: "ring-1 ring-success/40 bg-success-soft text-success",
  info: "ring-1 ring-info/40 bg-info-soft text-info",
};

const SIZE_CLASSES: Record<ChipSize, string> = {
  sm: "h-7 gap-1 px-2.5 text-xs",
  md: "h-8 gap-1.5 px-3 text-sm",
};

export function Chip({
  tone = "neutral",
  size = "sm",
  selected = false,
  as,
  leftIcon,
  className,
  children,
  type = "button",
  onClick,
  disabled,
  ...rest
}: ChipProps) {
  const classes = cn(
    "inline-flex max-w-full items-center rounded-full font-medium",
    ICON_SYSTEM.TRANSITION_CLASS,
    onClick || as === "button" ? ICON_SYSTEM.PRESS_CLASS : null,
    "hover:brightness-[0.98] dark:hover:brightness-110",
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-main/40",
    selected ? SELECTED_CLASSES[tone] : TONE_CLASSES[tone],
    SIZE_CLASSES[size],
    disabled && "cursor-not-allowed opacity-60 disabled:active:scale-100",
    className,
  );

  const content = (
    <>
      {leftIcon}
      <span className="truncate">{children}</span>
    </>
  );

  if (as === "span" || (!onClick && as !== "button")) {
    return (
      <span className={classes} {...(rest as Record<string, unknown>)}>
        {content}
      </span>
    );
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes} {...rest}>
      {content}
    </button>
  );
}

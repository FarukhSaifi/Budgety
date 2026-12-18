"use client";

import { type ReactNode } from "react";

import { SHELL_LAYOUT } from "@constants";

import { Button } from "@common";

import { AddIcon } from "@components/icons";

import { cn } from "@utils/cn";

export interface ShellPrimaryCtaButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
}

/** Desktop-style elevated primary CTA (add actions, empty states). */
export function ShellPrimaryCtaButton({
  label,
  onClick,
  disabled = false,
  children,
  className,
  size = "sm",
  fullWidth,
}: ShellPrimaryCtaButtonProps) {
  return (
    <Button
      size={size}
      fullWidth={fullWidth}
      className={cn(SHELL_LAYOUT.PRIMARY_CTA_BTN_CLASS, className)}
      leftIcon={<AddIcon className={SHELL_LAYOUT.PRIMARY_CTA_BTN_ICON_CLASS} />}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
    >
      {children ?? label}
    </Button>
  );
}
"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

import { ICON_SYSTEM, RESPONSIVE } from "@constants";

import { cn } from "@utils/cn";

import { BudgetyIcon, type BudgetyIconProps } from "./BudgetyIcon";

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Pass `icon` + optional `iconProps` or render `children` (e.g. custom SVG). */
  icon?: BudgetyIconProps["icon"];
  iconProps?: Omit<BudgetyIconProps, "icon">;
  children?: ReactNode;
  /** Default true — round hit area with ≥44px on mobile */
  touchTarget?: boolean;
};

export function IconButton({
  icon,
  iconProps,
  children,
  className,
  type = "button",
  touchTarget = true,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        ICON_SYSTEM.INTERACTIVE_BTN_CLASS,
        ICON_SYSTEM.PRESS_CLASS,
        touchTarget && RESPONSIVE.TOUCH_TARGET_CLASS,
        "rounded-full sm:rounded-lg",
        className,
      )}
      {...rest}
    >
      {icon ? <BudgetyIcon icon={icon} size="sm" tone="inherit" {...iconProps} /> : children}
    </button>
  );
}
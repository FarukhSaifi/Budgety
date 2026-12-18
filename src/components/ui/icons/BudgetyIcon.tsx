"use client";

import { ICON_SYSTEM, type IconSystemSize, type IconSystemTone } from "@constants";

import type { IconComponent, IconProps } from "@components/icons/types";

import { cn } from "@utils/cn";

export type BudgetyIconProps = IconProps & {
  icon: IconComponent;
  size?: IconSystemSize | number | string;
  tone?: IconSystemTone;
  decorative?: boolean;
};

/**
 * Consistent wrapper for Stitch Material Symbol SVGs (`@components/icons`).
 * Prefer `tone` + `size` tokens over ad-hoc `className` height/width.
 */
export function BudgetyIcon({
  icon: Icon,
  size = "sm",
  tone = "inherit",
  decorative = true,
  className,
  title,
  ...props
}: BudgetyIconProps) {
  const isTokenSize = typeof size === "string" && size in ICON_SYSTEM.SIZE_CLASS;
  const dimension = typeof size === "number" ? size : !isTokenSize && typeof size === "string" ? size : undefined;
  const sizeClass = isTokenSize ? ICON_SYSTEM.SIZE_CLASS[size as IconSystemSize] : undefined;

  return (
    <Icon
      size={dimension}
      title={decorative ? undefined : title}
      className={cn(
        "shrink-0",
        ICON_SYSTEM.TONE_CLASS[tone],
        sizeClass,
        ICON_SYSTEM.TRANSITION_CLASS,
        className,
      )}
      aria-hidden={decorative && !title ? true : undefined}
      {...props}
    />
  );
}
"use client";

import type { ReactNode } from "react";

import { cn } from "@utils/cn";

import { Stack } from "./Stack";
import { SurfaceCard } from "./SurfaceCard";
import { Text, type TextProps } from "./Text";

export interface StatBlockProps {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  footer?: ReactNode;
  dense?: boolean;
  /** Tighter three-up mobile KPI row — truncates label, `font-amount` values. */
  compact?: boolean;
  className?: string;
  labelClassName?: string;
  hintClassName?: string;
  valueClassName?: string;
  valueColor?: TextProps["color"];
}

/** KPI / metric tile for dashboards and analytics. */
export function StatBlock({
  label,
  value,
  hint,
  footer,
  dense,
  compact = false,
  className,
  labelClassName,
  hintClassName,
  valueClassName,
  valueColor = "default",
}: StatBlockProps) {
  const valueVariant = compact ? "amount" : "numeric";
  const defaultValueClass = compact
    ? cn(
        "min-w-0 truncate !text-xs !leading-tight",
        "md:text-display-balance md:!text-xl md:!leading-none lg:!text-2xl",
      )
    : "!text-xl !leading-none md:!text-2xl";

  return (
    <SurfaceCard
      dense={dense}
      interactive
      className={className}
      contentClassName={compact ? "!px-2 !py-2 sm:!px-3 md:!px-card-pad md:!py-3" : undefined}
    >
      <Stack spacing={compact ? 0.5 : 1} fullWidth className="min-w-0">
        <Text
          variant="caption"
          component="div"
          color="muted"
          truncate={compact}
          className={cn(
            "!font-medium",
            compact && "!text-[11px] !leading-tight md:!text-xs",
            labelClassName,
          )}
        >
          {label}
        </Text>
        <Text
          variant={valueVariant}
          color={valueColor}
          truncate={compact}
          className={cn(defaultValueClass, valueClassName)}
        >
          {value}
        </Text>
        {hint ? (
          compact ? (
            <div
              className={cn(
                "min-w-0 text-on-surface-variant !text-[10px] !leading-tight md:!text-xs",
                hintClassName,
              )}
            >
              {hint}
            </div>
          ) : (
            <Text variant="caption" component="div" color="muted" className={hintClassName}>
              {hint}
            </Text>
          )
        ) : null}
        {footer}
      </Stack>
    </SurfaceCard>
  );
}
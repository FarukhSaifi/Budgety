"use client";

import MuiTooltip, { type TooltipProps as MuiTooltipProps } from "@mui/material/Tooltip";

import { cn } from "@utils/cn";

export type TooltipProps = MuiTooltipProps;

export function Tooltip({ classes, ...props }: TooltipProps) {
  return (
    <MuiTooltip
      {...props}
      classes={{
        ...classes,
        tooltip: cn(
          "!rounded-md !border !border-outline-variant/40 !bg-card/95 !px-2.5 !py-1.5 !text-xs !font-medium !text-brand-deep !shadow-card backdrop-blur-md",
          classes?.tooltip,
        ),
      }}
    />
  );
}
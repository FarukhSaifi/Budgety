"use client";

import type { ReactNode } from "react";

import MuiStack, { type StackProps as MuiStackProps } from "@mui/material/Stack";
import type { ResponsiveStyleValue, SxProps, Theme } from "@mui/system";

import { DS_SPACING } from "@constants";

import { cn } from "@utils/cn";

import type { UiA11yProps } from "./uiA11yProps";

export type StackProps = UiA11yProps & {
  children: ReactNode;
  className?: string;
  direction?: MuiStackProps["direction"];
  /** Responsive spacing in theme units (1 = 8px). Prefer over ad-hoc gaps. */
  spacing?: MuiStackProps["spacing"];
  alignItems?: ResponsiveStyleValue<React.CSSProperties["alignItems"]>;
  justifyContent?: ResponsiveStyleValue<React.CSSProperties["justifyContent"]>;
  flexWrap?: ResponsiveStyleValue<React.CSSProperties["flexWrap"]>;
  component?: React.ElementType;
  /** Full width. */
  fullWidth?: boolean;
  sx?: SxProps<Theme>;
};

/**
 * Layout stack — MUI Stack with Budgety responsive spacing defaults.
 */
export function Stack({
  children,
  className,
  direction = "column",
  spacing = DS_SPACING.SECTION,
  alignItems,
  justifyContent,
  flexWrap,
  component = "div",
  fullWidth = false,
  sx,
  role,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-live": ariaLive,
  "aria-atomic": ariaAtomic,
  "aria-busy": ariaBusy,
  "aria-hidden": ariaHidden,
  "aria-current": ariaCurrent,
  "aria-checked": ariaChecked,
  "aria-expanded": ariaExpanded,
  "aria-controls": ariaControls,
  "aria-selected": ariaSelected,
  "aria-pressed": ariaPressed,
}: StackProps) {
  return (
    <MuiStack
      component={component}
      direction={direction}
      spacing={spacing}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={ariaDescribedby}
      aria-live={ariaLive}
      aria-atomic={ariaAtomic}
      aria-busy={ariaBusy}
      aria-hidden={ariaHidden}
      aria-current={ariaCurrent}
      aria-checked={ariaChecked}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-selected={ariaSelected}
      aria-pressed={ariaPressed}
      className={cn(fullWidth && "w-full", "min-w-0", className)}
      sx={[
        {
          ...(alignItems != null ? { alignItems } : null),
          ...(justifyContent != null ? { justifyContent } : null),
          ...(flexWrap != null ? { flexWrap } : null),
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {children}
    </MuiStack>
  );
}

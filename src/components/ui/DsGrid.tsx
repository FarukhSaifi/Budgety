"use client";

import type { ReactNode } from "react";

import Grid, { type GridProps } from "@mui/material/Grid";

import { DS_SPACING } from "@constants";

import { cn } from "@utils/cn";

export type DsGridProps = {
  children: ReactNode;
  className?: string;
  /** Responsive gap (theme spacing). Defaults comfort for summary / widget grids. */
  spacing?: GridProps["spacing"];
  columns?: GridProps["columns"];
};

export type DsGridItemProps = {
  children: ReactNode;
  className?: string;
  /**
   * Breakpoint sizes — mobile-first stack by default.
   * Example: `{ xs: 12, md: 6, lg: 4 }` for 1→2→3 columns.
   */
  size?: GridProps["size"];
};

/**
 * Responsive grid container — always full-width, min-width 0 to prevent overflow.
 */
export function DsGrid({
  children,
  className,
  spacing = DS_SPACING.SECTION,
  columns = 12,
}: DsGridProps) {
  return (
    <Grid
      container
      spacing={spacing}
      columns={columns}
      className={cn("w-full min-w-0", className)}
    >
      {children}
    </Grid>
  );
}

export function DsGridItem({
  children,
  className,
  size = { xs: 12 },
}: DsGridItemProps) {
  return (
    <Grid size={size} className={cn("min-w-0", className)}>
      {children}
    </Grid>
  );
}

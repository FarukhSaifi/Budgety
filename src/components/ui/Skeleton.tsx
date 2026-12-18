"use client";

import MuiSkeleton from "@mui/material/Skeleton";

import { cn } from "@utils/cn";

export type SkeletonVariant = "text" | "rectangular" | "rounded" | "circular";

export interface SkeletonProps {
  className?: string;
  variant?: SkeletonVariant;
  width?: number | string;
  height?: number | string;
  /** Accessible label for screen readers. */
  label?: string;
}

/**
 * Loading placeholder — MUI Skeleton behavior + Tailwind/token paint (no stock gray flash).
 */
export function Skeleton({
  className,
  variant = "rounded",
  width,
  height,
  label = "Loading",
}: SkeletonProps) {
  return (
    <MuiSkeleton
      variant={variant === "rounded" ? "rounded" : variant}
      width={width}
      height={height}
      animation="wave"
      aria-label={label}
      className={cn(
        "!bg-surface-container/80",
        "after:!bg-gradient-to-r after:from-transparent after:via-card/50 after:to-transparent",
        variant === "rounded" && "!rounded-lg",
        className,
      )}
    />
  );
}

export interface SkeletonBlockProps {
  className?: string;
  /** Minimum height for the block (e.g. chart placeholder). */
  minHeightClassName?: string;
  label?: string;
}

/** Card-shaped skeleton block for charts / panels. */
export function SkeletonBlock({
  className,
  minHeightClassName = "min-h-[220px]",
  label = "Loading",
}: SkeletonBlockProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-outline-variant/50 bg-card p-card-pad shadow-card",
        minHeightClassName,
        className,
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <Skeleton className="mb-3 !h-4 !w-1/3" variant="text" />
      <Skeleton className="!h-full !w-full !min-h-[160px]" variant="rounded" />
    </div>
  );
}

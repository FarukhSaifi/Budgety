"use client";

import { useEffect, useState, type ReactNode } from "react";

import Box from "@mui/material/Box";

import { DS_SPACING, PAGE_LAYOUT } from "@constants";

import { cn } from "@utils/cn";

import { Stack } from "./Stack";

export interface PageShellProps {
  children: ReactNode;
  className?: string;
  /** Soft page enter animation (default true). */
  animate?: boolean;
  /**
   * When true (default), apply touch-manipulation for a native-app feel.
   * Spacing stays CSS-responsive so JS breakpoints cannot jitter the stack.
   */
  nativeMobile?: boolean;
}

/**
 * Authenticated page root — max width, min-width 0, responsive vertical rhythm.
 * Mobile: single-column native feel. Desktop: airier stack (sidebar from AppShell).
 */
export function PageShell({
  children,
  className,
  animate = true,
  nativeMobile = true,
}: PageShellProps) {
  /** Run page enter only after first paint so dynamic content does not fight the animation. */
  const [enterReady, setEnterReady] = useState(false);
  useEffect(() => {
    if (!animate) return undefined;
    const id = requestAnimationFrame(() => setEnterReady(true));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  return (
    <Box
      component="div"
      className={cn(
        animate && enterReady && "motion-page-enter",
        "mx-auto w-full min-w-0",
        PAGE_LAYOUT.MAX_WIDTH_CLASS,
        nativeMobile && "touch-manipulation",
        className,
      )}
    >
      <Stack spacing={DS_SPACING.PAGE} fullWidth className="min-w-0">
        {children}
      </Stack>
    </Box>
  );
}

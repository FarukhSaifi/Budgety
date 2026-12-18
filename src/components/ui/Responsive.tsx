"use client";

import type { ReactNode } from "react";

export interface ResponsiveGateProps {
  children: ReactNode;
  /** Ignored — kept for API compatibility. CSS gates do not defer mount. */
  fallback?: ReactNode;
}

/**
 * Visible below `md` only. CSS gate avoids a JS media-query frame that swaps
 * mobile/desktop trees (layout jitter). Plain block wrappers — `display:contents`
 * can leave descendants queryable/visible in inconsistent ways across chrome.
 */
export function MobileOnly({ children }: ResponsiveGateProps) {
  return <div className="md:hidden">{children}</div>;
}

/**
 * Visible from `md` up. CSS gate so desktop chrome does not flash mobile-first.
 */
export function DesktopOnly({ children }: ResponsiveGateProps) {
  return <div className="hidden md:block">{children}</div>;
}

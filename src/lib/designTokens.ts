/**
 * Design-token bridge for non-CSS consumers (MUI theme, Recharts).
 * CSS variables in `src/app/globals.css` remain the source of truth;
 * Tailwind (`tailwind.config.js`) and `createBudgetyMuiTheme` both read them.
 */

export const CSS_COLOR_TOKENS = {
  PRIMARY: "var(--color-primary)",
  PRIMARY_CONTAINER: "var(--color-primary-container)",
  ON_PRIMARY: "var(--color-on-primary)",
  SURFACE: "var(--color-surface)",
  SURFACE_LOW: "var(--color-surface-low)",
  SURFACE_CONTAINER: "var(--color-surface-container)",
  CARD: "var(--color-card)",
  ON_SURFACE: "var(--color-on-surface)",
  ON_SURFACE_VARIANT: "var(--color-on-surface-variant)",
  OUTLINE: "var(--color-outline)",
  OUTLINE_VARIANT: "var(--color-outline-variant)",
  INCOME: "var(--color-income)",
  EXPENSE: "var(--color-expense)",
  SUCCESS: "var(--color-success)",
  WARNING: "var(--color-warning)",
  ERROR: "var(--color-error)",
  INFO: "var(--color-info)",
  FOCUS_RING: "var(--focus-ring)",
} as const;

export const CSS_RADIUS_TOKENS = {
  SM: "var(--radius-sm)",
  MD: "var(--radius-md)",
  LG: "var(--radius-lg)",
  XL: "var(--radius-xl)",
} as const;

export const CSS_SHADOW_TOKENS = {
  CARD: "var(--shadow-card)",
  ELEVATED: "var(--shadow-elevated)",
} as const;

export const CSS_MOTION_TOKENS = {
  DURATION_FAST: "var(--duration-fast)",
  DURATION_NORMAL: "var(--duration-normal)",
  EASE_STANDARD: "var(--ease-standard)",
} as const;

export const CSS_FONT_TOKENS = {
  /** JetBrains Mono — body, labels, MUI default typography. */
  SANS: "var(--font-sans)",
  /** Geist tabular lining — amounts, balances, totals, numeric axis ticks, date digits. */
  NUMERIC: "var(--font-numeric)",
} as const;

/**
 * Resolved hex for MUI after hydration.
 * Do not call during SSR or the hydration render — computed colors can differ
 * from the fallback strings (`#ffffff` vs `#fff`) and change Emotion classes.
 */
export function readCssVar(name: string, fallback: string): string {
  if (typeof window === "undefined" || typeof getComputedStyle === "undefined") {
    return fallback;
  }
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

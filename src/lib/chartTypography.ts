import { CHART_CONFIG, FONT_NUMERIC } from "@constants";

import { CHART_THEME_COLORS } from "@/lib/theme";

export type ChartAxisTickSize = "sm" | "md";

const TICK_FONT_SIZE: Record<ChartAxisTickSize, number> = {
  sm: 11,
  md: CHART_CONFIG.TICK_FONT_SIZE,
};

/** Recharts axis tick — theme tick color + tabular Geist stack from design tokens. */
export function chartAxisTickStyle(size: ChartAxisTickSize = "sm") {
  return {
    fontSize: TICK_FONT_SIZE[size],
    fill: CHART_THEME_COLORS.TICK,
    fontFamily: FONT_NUMERIC.STACK,
  } as const;
}

/** Tooltip / item rows that show currency values in charts. */
export function chartTooltipNumericFont() {
  return { fontFamily: FONT_NUMERIC.STACK } as const;
}
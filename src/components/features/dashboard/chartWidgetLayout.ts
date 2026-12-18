import { CHART_CONFIG } from "@constants";

/** Fixed plot slot — pair with the same height in ChartFallback to limit CLS. */
export const dashboardChartPlotStyle = {
  height: CHART_CONFIG.DASHBOARD_PLOT_HEIGHT,
} as const;
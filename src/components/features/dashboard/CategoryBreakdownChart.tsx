"use client";

import { useMemo } from "react";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, type TooltipContentProps } from "recharts";

import { CHART_CONFIG, CURRENCY_SYMBOL, DESIGN_SYSTEM_UI, UI_TEXT } from "@constants";

import { Text } from "@ui";

import { dashboardChartPlotStyle } from "@components/features/dashboard/chartWidgetLayout";
import { DashboardWidget } from "@components/features/dashboard/DashboardWidget";


import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useNavigateToCategoryTransactions } from "@hooks/useNavigateToCategoryTransactions";
import { useAppSelector } from "@store/hooks";
import { selectSpendingByCategory } from "@store/selectors/periodSelectors";
import { cn } from "@utils/cn";
import { buildGroupedCategoryChartSlices, type CategoryChartSlice } from "@utils/colorUtils";
import { exportChartData } from "@utils/exportUtils";

import { CHART_THEME_COLORS } from "@/lib/theme";

function CustomTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const { formatCurrencyForChart, numericClassName } = useCurrencyFormatter();

  if (active && payload && payload.length) {
    const item = payload[0];
    return (
      <div className="rounded-xl border border-outline-variant/50 bg-card px-3 py-2 shadow-elevated">
        <div className="mb-0.5 text-sm font-medium text-brand-deep">{item.name}</div>
        <div className={`text-sm font-medium text-on-surface-variant ${numericClassName}`}>
          {formatCurrencyForChart(Number(item.value))}
        </div>
      </div>
    );
  }
  return null;
}

interface CategoryBreakdownChartProps {
  className?: string;
}

export default function CategoryBreakdownChart({ className = "" }: CategoryBreakdownChartProps) {
  const spendingByCategory = useAppSelector(selectSpendingByCategory);
  const navigateToCategory = useNavigateToCategoryTransactions();
  const { formatCurrencyForChart, formatCurrency } = useCurrencyFormatter();

  const { slices: chartData, total } = useMemo(
    () => buildGroupedCategoryChartSlices(spendingByCategory),
    [spendingByCategory],
  );

  const handleExport = () => {
    const exportData = chartData.map((item) => ({
      Category: item.name,
      Amount: item.value,
      Percentage: `${((item.value / (total || 1)) * 100).toFixed(2)}%`,
    }));
    exportChartData(exportData, "category_breakdown");
  };

  const handleSliceClick = (slice: CategoryChartSlice) => {
    navigateToCategory(slice.name);
  };

  return (
    <DashboardWidget
      title={DESIGN_SYSTEM_UI.DASHBOARD_CATEGORY_BREAKDOWN}
      onExport={handleExport}
      className={className}
      quietTitle
      fillHeight
    >
      {chartData.length === 0 ? (
        <div
          className="flex items-center justify-center px-2 text-center"
          style={dashboardChartPlotStyle}
        >
          <Text variant="caption" color="muted">
            {UI_TEXT.NO_SPENDING_DATA}
          </Text>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col" style={dashboardChartPlotStyle}>
          <div
            className="relative mx-auto w-full max-w-[240px]"
            style={{ height: CHART_CONFIG.DASHBOARD_PIE_AREA_HEIGHT }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={CHART_CONFIG.PIE_INNER_RADIUS}
                  outerRadius={CHART_CONFIG.PIE_OUTER_RADIUS}
                  paddingAngle={chartData.length > 1 ? 2 : 0}
                  strokeWidth={1}
                  style={{ cursor: "pointer" }}
                  activeShape={{ stroke: "var(--color-primary)", strokeWidth: 2 }}
                  onClick={(_, index) => {
                    const slice = chartData[index];
                    if (slice) handleSliceClick(slice);
                  }}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      stroke={CHART_THEME_COLORS.SEGMENT_STROKE}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <Text variant="caption" color="muted" className="!font-medium">
                {DESIGN_SYSTEM_UI.CHART_TOTAL_SPENT}
              </Text>
              <Text variant="numeric" className="mt-0.5 !text-lg md:!text-xl">
                {CURRENCY_SYMBOL}
                {formatCurrency(total)}
              </Text>
            </div>
          </div>
          <ul
            className={cn(
              "mt-auto flex flex-wrap justify-center gap-x-3 gap-y-1.5 px-1 pt-2",
              chartData.length > 4 && "max-h-[4.5rem] overflow-y-auto",
            )}
          >
            {chartData.map((item) => {
              const pct = ((item.value / (total || 1)) * 100).toFixed(1);
              return (
                <li key={item.name}>
                  <button
                    type="button"
                    onClick={() => handleSliceClick(item)}
                    className={cn(
                      "flex max-w-[11rem] items-center gap-1.5 rounded-lg px-1 py-0.5 text-[11px] text-on-surface-variant/90",
                      "transition-colors hover:bg-surface-low hover:text-brand-deep",
                    )}
                    title={formatCurrencyForChart(item.value)}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                      aria-hidden
                    />
                    <span className="truncate">
                      {item.name}{" "}
                      <span className="font-numeric text-on-surface-variant/70">({pct}%)</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </DashboardWidget>
  );
}
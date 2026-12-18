"use client";

import { useMemo } from "react";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, type TooltipContentProps } from "recharts";

import { CHART_CONFIG, CURRENCY_SYMBOL, UI_TEXT } from "@constants";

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
      <div className="rounded-xl border border-outline-variant/60 bg-card px-3 py-2 shadow-elevated">
        <div className="mb-0.5 text-sm font-semibold text-brand-deep">{item.name}</div>
        <div className={`text-sm font-medium text-primary-main ${numericClassName}`}>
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
      title={UI_TEXT.CATEGORY_BREAKDOWN}
      onExport={handleExport}
      className={className}
    >
      {chartData.length === 0 ? (
        <div className="flex h-[280px] items-center justify-center">
          <p className="text-sm text-on-surface-variant">{UI_TEXT.NO_SPENDING_DATA}</p>
        </div>
      ) : (
        <div className="flex h-full flex-col">
          <div
            className="relative mx-auto w-full max-w-[260px]"
            style={{ height: CHART_CONFIG.DEFAULT_CHART_HEIGHT - 48 }}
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
                  paddingAngle={2}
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
              <p className="text-xs font-medium text-on-surface-variant">{UI_TEXT.TOTAL_SPENT}</p>
              <p className="mt-0.5 text-lg font-bold tabular-nums tracking-tight text-brand-deep">
                {CURRENCY_SYMBOL}
                {formatCurrency(total)}
              </p>
            </div>
          </div>
          <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 px-2">
            {chartData.map((item) => {
              const pct = ((item.value / (total || 1)) * 100).toFixed(1);
              return (
                <li key={item.name}>
                  <button
                    type="button"
                    onClick={() => handleSliceClick(item)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-1 py-0.5 text-xs text-on-surface-variant",
                      "transition-colors hover:bg-surface-low hover:text-brand-deep",
                    )}
                    title={formatCurrencyForChart(item.value)}
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />
                    <span className="truncate">
                      {item.name}{" "}
                      <span className="font-numeric text-outline">({pct}%)</span>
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
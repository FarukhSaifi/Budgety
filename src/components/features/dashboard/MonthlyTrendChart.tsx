"use client";

import { useMemo } from "react";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import {
  CHART_CONFIG,
  CURRENCY_SYMBOL,
  DESIGN_SYSTEM_UI,
  DISPLAY_LIMITS,
  UI_TEXT,
  VIEW_PERIODS,
} from "@constants";

import { Text } from "@ui";

import { dashboardChartPlotStyle } from "@components/features/dashboard/chartWidgetLayout";
import { DashboardWidget } from "@components/features/dashboard/DashboardWidget";


import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { useUiPeriod } from "@hooks/useUiPeriod";
import { useAppSelector } from "@store/hooks";
import { exportChartData } from "@utils/exportUtils";
import { buildRollingMonthTrend } from "@utils/periodFilter";

import { chartAxisTickStyle, chartTooltipNumericFont } from "@/lib/chartTypography";
import { CHART_THEME_COLORS } from "@/lib/theme";
import type { ViewPeriod } from "@/types";

const TOOLTIP_STYLE = {
  backgroundColor: "var(--color-card)",
  border: "1px solid var(--color-outline-variant)",
  borderRadius: "12px",
  boxShadow: "var(--shadow-elevated)",
  color: "var(--color-on-surface)",
};

interface MonthlyTrendChartProps {
  className?: string;
}

type TrendDatum = {
  key: string;
  label: string;
  Income: number;
  Expense: number;
};

export default function MonthlyTrendChart({ className = "" }: MonthlyTrendChartProps) {
  const transactions = useAppSelector((s) => s.transactions.items);
  const { selectedMonth, selectedYear } = useAppSelector((s) => s.ui);
  const { setPeriod } = useUiPeriod();
  const { formatCurrencyForChart, formatCompactCurrency } = useCurrencyFormatter();
  const chartData = useMemo((): TrendDatum[] => {
    return buildRollingMonthTrend(transactions, selectedMonth, selectedYear, DISPLAY_LIMITS.TREND_MONTHS).map(
      ({ key, label, Income, Expense }) => ({ key, label, Income, Expense }),
    );
  }, [transactions, selectedMonth, selectedYear]);

  const handleMonthSelect = (key: string) => {
    const [yearPart, monthPart] = key.split("-");
    const year = Number(yearPart);
    const month = Number(monthPart);
    if (!year || !month) return;
    setPeriod({
      viewPeriod: VIEW_PERIODS.MONTHLY as ViewPeriod,
      selectedMonth: month,
      selectedYear: year,
    });
  };

  const handleExport = () => {
    const exportData = chartData.map((item) => ({
      Period: item.label,
      Income: item.Income,
      Expense: item.Expense,
      Net: item.Income - item.Expense,
    }));
    exportChartData(exportData, "monthly_trend");
  };

  const empty = chartData.every((d) => d.Income === 0 && d.Expense === 0);

  const legendLabel = (value: string) =>
    value === "Expense" ? UI_TEXT.EXPENSE : value === "Income" ? UI_TEXT.INCOME : value;

  return (
    <DashboardWidget
      title={DESIGN_SYSTEM_UI.DASHBOARD_MONTHLY_TREND}
      onExport={handleExport}
      className={className}
      quietTitle
      fillHeight
    >
      {empty ? (
        <div
          className="flex items-center justify-center px-2 text-center"
          style={dashboardChartPlotStyle}
        >
          <Text variant="caption" color="muted">
            {UI_TEXT.NO_DATA_AVAILABLE}
          </Text>
        </div>
      ) : (
        <div style={dashboardChartPlotStyle}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{
                top: CHART_CONFIG.TREND_MARGIN.top,
                right: CHART_CONFIG.TREND_MARGIN.right,
                left: CHART_CONFIG.TREND_MARGIN.left,
                bottom: CHART_CONFIG.TREND_MARGIN.bottom,
              }}
              barGap={4}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_THEME_COLORS.GRID} />
              <XAxis
                dataKey="label"
                tick={chartAxisTickStyle("md")}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${CURRENCY_SYMBOL}${formatCompactCurrency(Number(v) || 0)}`}
                tick={chartAxisTickStyle("md")}
                axisLine={false}
                tickLine={false}
                width={CHART_CONFIG.Y_AXIS_WIDTH}
                tickCount={CHART_CONFIG.Y_AXIS_TICK_COUNT}
              />
              <Tooltip
                formatter={(value) => formatCurrencyForChart(Number(value))}
                contentStyle={{ ...TOOLTIP_STYLE, ...chartTooltipNumericFont() }}
                labelStyle={{ color: "var(--color-on-surface)", fontFamily: "var(--font-sans)" }}
                itemStyle={{
                  color: "var(--color-on-surface-variant)",
                  ...chartTooltipNumericFont(),
                }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                formatter={legendLabel}
                wrapperStyle={{
                  fontSize: CHART_CONFIG.DASHBOARD_LEGEND_FONT_SIZE,
                  paddingTop: 6,
                  color: "var(--color-on-surface-variant)",
                  opacity: 0.9,
                }}
              />
              <Bar
                dataKey="Expense"
                fill={CHART_THEME_COLORS.EXPENSE}
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                cursor="pointer"
                activeBar={{ fillOpacity: 0.88 }}
                onClick={(bar) => {
                  const row = bar?.payload as TrendDatum | undefined;
                  if (row?.key) handleMonthSelect(row.key);
                }}
              />
              <Bar
                dataKey="Income"
                fill={CHART_THEME_COLORS.INCOME}
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                cursor="pointer"
                activeBar={{ fillOpacity: 0.88 }}
                onClick={(bar) => {
                  const row = bar?.payload as TrendDatum | undefined;
                  if (row?.key) handleMonthSelect(row.key);
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </DashboardWidget>
  );
}

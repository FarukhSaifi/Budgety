"use client";

import type { ReactNode } from "react";

import Box from "@mui/material/Box";

import { DS_SPACING } from "@constants";

import { Section, Stack, SurfaceCard, Text } from "@ui";

import { DashboardWidget } from "@components/features/dashboard/DashboardWidget";

import { cn } from "@utils/cn";

export type AnalyticsMetricCardProps = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  topRight?: ReactNode;
  footer?: ReactNode;
  className?: string;
  dense?: boolean;
};

/** KPI tile — SurfaceCard + typography tokens. */
export function AnalyticsMetricCard({
  label,
  value,
  hint,
  icon,
  topRight,
  footer,
  className,
  dense,
}: AnalyticsMetricCardProps) {
  return (
    <SurfaceCard dense={dense} className={cn("h-full", className)} interactive>
      <Stack spacing={1} fullWidth>
        {(icon || topRight) && (
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" fullWidth>
            {icon ? <Box className="flex shrink-0 items-center justify-center">{icon}</Box> : <span />}
            {topRight}
          </Stack>
        )}
        <Text variant="caption" color="muted" className="!font-medium !normal-case">
          {label}
        </Text>
        <Text variant="numeric" className="!text-xl md:!text-2xl">
          {value}
        </Text>
        {hint ? (
          <Text variant="caption" className="!text-xs">
            {hint}
          </Text>
        ) : null}
        {footer}
      </Stack>
    </SurfaceCard>
  );
}

export type AnalyticsChartWidgetProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  onRefresh?: () => void;
  onExport?: () => void;
  className?: string;
};

/** Chart panel — DashboardWidget + optional subtitle. */
export function AnalyticsChartWidget({
  title,
  subtitle,
  children,
  action,
  onRefresh,
  onExport,
  className,
}: AnalyticsChartWidgetProps) {
  return (
    <DashboardWidget
      title={title}
      action={action}
      onRefresh={onRefresh}
      onExport={onExport}
      className={className}
    >
      {subtitle ? (
        <Text variant="caption" className="mb-3 block">
          {subtitle}
        </Text>
      ) : null}
      {children}
    </DashboardWidget>
  );
}

export type AnalyticsBoardSectionProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
  enter?: boolean;
  enterDelay?: 0 | 1 | 2;
  titleId?: string;
};

/** Analytics board zone — quiet section title + optional lead copy. */
export function AnalyticsBoardSection({
  title,
  subtitle,
  children,
  actions,
  enter,
  enterDelay = 0,
  titleId,
}: AnalyticsBoardSectionProps) {
  return (
    <Section
      quietTitle
      title={title}
      titleId={titleId}
      actions={actions}
      enter={enter}
      enterDelay={enterDelay}
    >
      <Stack spacing={DS_SPACING.SECTION} fullWidth>
        {subtitle ? (
          <Text variant="caption" color="muted" className="max-w-3xl !-mt-1 block leading-relaxed">
            {subtitle}
          </Text>
        ) : null}
        {children}
      </Stack>
    </Section>
  );
}
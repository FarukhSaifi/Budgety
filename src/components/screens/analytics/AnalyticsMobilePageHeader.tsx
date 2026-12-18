"use client";

import type { ReactNode } from "react";

import { DS_SPACING, SHELL_LAYOUT, UI_TEXT } from "@constants";

import { dsMotionClassName, Stack, Text } from "@ui";

import { cn } from "@utils/cn";

import { AnalyticsHeaderActionsMobile } from "./AnalyticsHeaderActionsMobile";
import { AnalyticsSearchField } from "./AnalyticsSearchField";

export interface AnalyticsMobilePageHeaderProps {
  periodControl: ReactNode;
  search: string;
  onSearchChange: (value: string) => void;
  onOpenReports: () => void;
  onTaxExport: () => void;
}

/** Mobile Analytics page chrome — title, period toolbar, and search (matches Transactions rhythm). */
export function AnalyticsMobilePageHeader({
  periodControl,
  search,
  onSearchChange,
  onOpenReports,
  onTaxExport,
}: AnalyticsMobilePageHeaderProps) {
  return (
    <header className={cn("min-w-0 w-full", dsMotionClassName({ enter: true, enterDelay: 0 }))}>
      <Stack spacing={DS_SPACING.INLINE} fullWidth>
        <Stack
          direction="row"
          alignItems="flex-start"
          justifyContent="space-between"
          spacing={1.5}
          className="gap-2"
          fullWidth
        >
          <Stack spacing={0.5} className="min-w-0 flex-1">
            <Text variant="title" component="h1" id="analytics-page-heading" className="!text-xl sm:!text-2xl">
              {UI_TEXT.ANALYTICS_AND_REPORTS}
            </Text>
            <Text variant="caption" color="muted" className="text-sm leading-snug">
              {UI_TEXT.ANALYTICS_PAGE_SUBTITLE}
            </Text>
          </Stack>
          <AnalyticsHeaderActionsMobile onOpenReports={onOpenReports} onTaxExport={onTaxExport} />
        </Stack>

        <div className={cn(SHELL_LAYOUT.MOBILE_TOOLBAR_ROW_CLASS, "justify-center")}>
          <div className={SHELL_LAYOUT.MOBILE_TOOLBAR_PERIOD_SLOT_CLASS}>{periodControl}</div>
        </div>

        <AnalyticsSearchField layout="bar" value={search} onChange={onSearchChange} />
      </Stack>
    </header>
  );
}
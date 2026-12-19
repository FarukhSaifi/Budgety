"use client";

import { SHELL_LAYOUT, UI_TEXT } from "@constants";

import { Stack, Text } from "@ui";

import { cn } from "@utils/cn";

import { AnalyticsHeaderActionsDesktop } from "./AnalyticsHeaderActionsDesktop";
import { AnalyticsSearchField } from "./AnalyticsSearchField";

export interface AnalyticsDesktopPageHeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
  onOpenReports: () => void;
  onTaxExport: () => void;
}

/** Desktop analytics chrome — subtitle + toolbar (TopBar owns title & period). */
export function AnalyticsDesktopPageHeader({
  search,
  onSearchChange,
  onOpenReports,
  onTaxExport,
}: AnalyticsDesktopPageHeaderProps) {
  return (
    <div className="hidden md:block">
      <Stack spacing={1.25} fullWidth className={cn("motion-section-enter min-w-0")}>
        <Text variant="caption" color="muted" className="max-w-2xl text-sm leading-snug">
          {UI_TEXT.ANALYTICS_PAGE_SUBTITLE}
        </Text>
        <div className={cn(SHELL_LAYOUT.DESKTOP_TOOLBAR_ROW_CLASS, "w-full min-w-0 justify-between gap-3")}>
          <div className="min-w-0 max-w-xl flex-1">
            <AnalyticsSearchField layout="pill" value={search} onChange={onSearchChange} className="w-full" />
          </div>
          <AnalyticsHeaderActionsDesktop onOpenReports={onOpenReports} onTaxExport={onTaxExport} />
        </div>
      </Stack>
    </div>
  );
}
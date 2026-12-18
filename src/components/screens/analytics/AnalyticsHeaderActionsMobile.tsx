"use client";

import { RESPONSIVE, UI_TEXT } from "@constants";

import { Stack } from "@ui";

import { DescriptionIcon, DownloadIcon } from "@components/icons";

import { cn } from "@utils/cn";

export interface AnalyticsHeaderActionsMobileProps {
  onOpenReports: () => void;
  onTaxExport: () => void;
}

export function AnalyticsHeaderActionsMobile({
  onOpenReports,
  onTaxExport,
}: AnalyticsHeaderActionsMobileProps) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" className="shrink-0 flex-nowrap self-end">
      <button
        type="button"
        className={cn(
          RESPONSIVE.TOUCH_TARGET_CLASS,
          "inline-flex items-center justify-center rounded-full border border-outline-variant bg-card transition-colors hover:bg-surface-low",
        )}
        aria-label={UI_TEXT.REPORTS_TAB}
        onClick={onOpenReports}
      >
        <DescriptionIcon className="h-5 w-5 text-brand-deep" />
      </button>
      <button
        type="button"
        className={cn(
          RESPONSIVE.TOUCH_TARGET_CLASS,
          "inline-flex items-center justify-center rounded-full border border-outline-variant bg-card transition-colors hover:bg-surface-low",
        )}
        aria-label={UI_TEXT.TAX_EXPORT}
        onClick={onTaxExport}
      >
        <DownloadIcon className="h-5 w-5 text-brand-deep" />
      </button>
    </Stack>
  );
}
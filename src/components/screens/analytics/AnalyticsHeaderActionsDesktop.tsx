"use client";

import { type ReactNode } from "react";

import { ICON_SYSTEM, UI_TEXT } from "@constants";

import { Button, Stack } from "@ui";

import { DescriptionIcon, DownloadIcon } from "@components/icons";

export interface AnalyticsHeaderActionsDesktopProps {
  searchField?: ReactNode;
  onOpenReports: () => void;
  onTaxExport: () => void;
}

export function AnalyticsHeaderActionsDesktop({
  searchField,
  onOpenReports,
  onTaxExport,
}: AnalyticsHeaderActionsDesktopProps) {
  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      className="shrink-0 flex-nowrap justify-end"
    >
      {searchField ? <div className="min-w-0 shrink md:max-w-xs">{searchField}</div> : null}
      <Stack direction="row" spacing={1} alignItems="center" className="shrink-0 flex-nowrap">
        <Button
          size="sm"
          variant="outline"
          leftIcon={<DescriptionIcon className={ICON_SYSTEM.SIZE_CLASS.xs} />}
          onClick={onOpenReports}
        >
          {UI_TEXT.REPORTS_TAB}
        </Button>
        <Button
          size="sm"
          variant="outline"
          leftIcon={<DownloadIcon className={ICON_SYSTEM.SIZE_CLASS.xs} />}
          onClick={onTaxExport}
        >
          {UI_TEXT.TAX_EXPORT}
        </Button>
      </Stack>
    </Stack>
  );
}
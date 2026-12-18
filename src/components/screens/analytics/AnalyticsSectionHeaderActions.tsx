"use client";

import { type ReactNode } from "react";

import { DesktopOnly, MobileOnly } from "@ui";

import { AnalyticsHeaderActionsDesktop } from "./AnalyticsHeaderActionsDesktop";
import { AnalyticsHeaderActionsMobile } from "./AnalyticsHeaderActionsMobile";

export interface AnalyticsSectionHeaderActionsProps {
  searchField: ReactNode;
  onOpenReports: () => void;
  onTaxExport: () => void;
}

/** Analytics page `Section` actions: separate mobile vs desktop chrome. */
export function AnalyticsSectionHeaderActions({
  searchField,
  onOpenReports,
  onTaxExport,
}: AnalyticsSectionHeaderActionsProps) {
  return (
    <>
      <MobileOnly>
        <AnalyticsHeaderActionsMobile
          onOpenReports={onOpenReports}
          onTaxExport={onTaxExport}
        />
      </MobileOnly>
      <DesktopOnly>
        <AnalyticsHeaderActionsDesktop
          searchField={searchField}
          onOpenReports={onOpenReports}
          onTaxExport={onTaxExport}
        />
      </DesktopOnly>
    </>
  );
}
"use client";

import { UI_TEXT } from "@constants";

import { Text } from "@ui";

/** Desktop-only eyebrow for Analytics — mobile uses `AnalyticsMobilePageHeader`. */
export function AnalyticsSectionHeaderLead() {
  return (
    <Text variant="caption" color="muted" className="text-sm leading-snug">
      {UI_TEXT.ANALYTICS_PAGE_SUBTITLE}
    </Text>
  );
}
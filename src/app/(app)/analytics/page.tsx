"use client";

import { Suspense } from "react";

import dynamic from "next/dynamic";

import { DESIGN_SYSTEM_UI } from "@constants";

import { Spinner } from "@common";

const AnalyticsScreen = dynamic(
  () =>
    import("@components/screens/analytics/AnalyticsScreen").then((m) => ({
      default: m.AnalyticsScreen,
    })),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-on-surface-variant"
        role="status"
        aria-live="polite"
      >
        <Spinner className="h-5 w-5" />
        <span>{DESIGN_SYSTEM_UI.CHART_LOADING}</span>
      </div>
    ),
  },
);

export default function AnalyticsPage() {
  return (
    <Suspense fallback={null}>
      <AnalyticsScreen />
    </Suspense>
  );
}
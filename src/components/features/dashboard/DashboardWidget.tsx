"use client";

import type { ReactNode } from "react";

import { UI_TEXT } from "@constants";

import { SurfaceCard } from "@ui";

import { IconButton } from "@ui/icons";

import { DownloadIcon, RefreshIcon } from "@components/icons";

import { cn } from "@utils/cn";

export interface DashboardWidgetProps {
  title: string;
  children: ReactNode;
  onRefresh?: () => void;
  onExport?: () => void;
  action?: ReactNode;
  className?: string;
  /** Match dashboard chart pair height in grid cells. */
  fillHeight?: boolean;
  /** Sentence-case caption header (StatBlock / SafeToSpend). */
  quietTitle?: boolean;
  /** Flush body for divided lists (`TransactionPanelList`). */
  flushList?: boolean;
}

/**
 * Dashboard panel shell — design-system SurfaceCard (MUI Card) only.
 */
export function DashboardWidget({
  title,
  children,
  onRefresh,
  onExport,
  action,
  className,
  fillHeight = false,
  quietTitle = false,
  flushList = false,
}: DashboardWidgetProps) {
  const headerAction = (
    <div className="flex items-center gap-0.5 text-on-surface-variant">
      {action}
      {onRefresh ? (
        <IconButton
          type="button"
          onClick={onRefresh}
          icon={RefreshIcon}
          iconProps={{ size: "xs" }}
          aria-label={UI_TEXT.REFRESH}
          title={UI_TEXT.REFRESH}
        />
      ) : null}
      {onExport ? (
        <IconButton
          type="button"
          onClick={onExport}
          icon={DownloadIcon}
          iconProps={{ size: "xs" }}
          aria-label={UI_TEXT.EXPORT_DATA}
          title={UI_TEXT.EXPORT_DATA}
        />
      ) : null}
    </div>
  );

  return (
    <SurfaceCard
      title={title}
      action={headerAction}
      interactive
      quietTitle={quietTitle}
      fillHeight={fillHeight}
      className={cn("!border-outline-variant/40", className)}
      contentClassName={flushList ? "!p-0" : "!pt-1.5"}
    >
      <div className={cn(fillHeight && "flex min-h-0 flex-1 flex-col")}>{children}</div>
    </SurfaceCard>
  );
}

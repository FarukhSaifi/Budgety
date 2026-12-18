"use client";

import type { ReactNode } from "react";

import { ICON_SYSTEM, UI_TEXT } from "@constants";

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
}

export function DashboardWidget({
  title,
  children,
  onRefresh,
  onExport,
  action,
  className,
}: DashboardWidgetProps) {
  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-lg border border-outline-variant/60 bg-card shadow-card",
        ICON_SYSTEM.CARD_HOVER_CLASS,
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-outline-variant/60 px-card-pad pb-3 pt-4 md:px-6">
        <h3 className="text-base font-bold text-brand-deep">{title}</h3>
        <div className="flex items-center gap-0.5 text-on-surface-variant">
          {action}
          {onRefresh && (
            <IconButton
              type="button"
              onClick={onRefresh}
              icon={RefreshIcon}
              iconProps={{ size: "xs" }}
              aria-label={UI_TEXT.REFRESH}
              title={UI_TEXT.REFRESH}
            />
          )}
          {onExport && (
            <IconButton
              type="button"
              onClick={onExport}
              icon={DownloadIcon}
              iconProps={{ size: "xs" }}
              aria-label={UI_TEXT.EXPORT_DATA}
              title={UI_TEXT.EXPORT_DATA}
            />
          )}
        </div>
      </div>
      <div className="flex-1 px-3 pb-5 pt-2 md:px-card-pad md:pb-6 xl:px-6">{children}</div>
    </div>
  );
}

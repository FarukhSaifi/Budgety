"use client";

import type { ReactNode } from "react";

import { ChevronRightIcon } from "@components/icons";
import type { IconComponent } from "@components/icons";

import { cn } from "@utils/cn";


export interface ProfileSettingRowProps {
  icon: IconComponent;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  onClick?: () => void;
  className?: string;
  danger?: boolean;
}

export function ProfileSettingRow({
  icon: Icon,
  title,
  subtitle,
  badge,
  onClick,
  className,
  danger,
}: ProfileSettingRowProps) {
  const interactive = Boolean(onClick);
  const rowClass = cn(
    "flex w-full items-center gap-3 border-b border-outline-variant/60 py-3.5 text-left last:border-b-0",
    interactive && "transition-colors hover:bg-surface-low/80",
    className,
  );
  const inner = (
    <>
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          danger ? "bg-rose-50 text-expense" : "bg-surface-low text-brand-deep",
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn("text-sm font-semibold", danger ? "text-expense" : "text-brand-deep")}>{title}</p>
          {badge}
        </div>
        {subtitle && <p className="truncate text-xs text-on-surface-variant">{subtitle}</p>}
      </div>
      {interactive ? <ChevronRightIcon className="h-5 w-5 shrink-0 text-outline" /> : null}
    </>
  );

  if (interactive) {
    return (
      <button type="button" onClick={onClick} className={rowClass}>
        {inner}
      </button>
    );
  }

  return <div className={rowClass}>{inner}</div>;
}

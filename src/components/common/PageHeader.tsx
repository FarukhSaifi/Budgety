"use client";

import type { ReactNode } from "react";

import { SHELL_LAYOUT } from "@constants";

import { MobileShellMenuButton } from "@components/shell/ShellMobileNav";

import { cn } from "@utils/cn";

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Shown on the right on mobile; use for actions or overflow menu */
  trailing?: ReactNode;
  /** When true, show hamburger for secondary destinations (below `md` only) */
  showMobileMenu?: boolean;
  className?: string;
}

/**
 * In-screen mobile header for tabs that hide TopBar on phone (`SELF_HEADER_TABS`).
 * Desktop title remains in `TopBar`.
 */
export function PageHeader({
  title,
  subtitle,
  trailing,
  showMobileMenu = true,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn(SHELL_LAYOUT.MOBILE_SCREEN_HEADER_CLASS, className)}>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {showMobileMenu ? <MobileShellMenuButton /> : null}
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-brand-deep">{title}</h1>
          {subtitle ? (
            <p className="truncate text-sm text-on-surface-variant">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {trailing ? <div className="shrink-0">{trailing}</div> : null}
    </header>
  );
}
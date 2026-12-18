import type { HTMLAttributes, ReactNode } from "react";

import { ICON_SYSTEM } from "@constants";

import { cn } from "@utils/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  /** Subtle hover elevation for clickable cards */
  interactive?: boolean;
}

export function Card({ padded = true, interactive = false, className, children, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        "glass-card rounded-card shadow-card",
        padded && "p-card-pad md:p-6",
        interactive && ICON_SYSTEM.CARD_HOVER_CLASS,
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, action, className }: CardHeaderProps) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-brand-deep">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-on-surface-variant">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

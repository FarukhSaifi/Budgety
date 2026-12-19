"use client";

import type { ReactNode } from "react";

import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardHeader from "@mui/material/CardHeader";

import { cn } from "@utils/cn";

import { dsMotionClassName, type DsMotionProps } from "./dsMotion";

export interface SurfaceCardProps extends DsMotionProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  /** Tighter padding for dense lists. */
  dense?: boolean;
  /** Optional header title (MUI CardHeader). */
  title?: ReactNode;
  /** Optional header action. */
  action?: ReactNode;
  /** Disable CardContent padding wrapper (caller owns layout). */
  disableContentPadding?: boolean;
  /** Accessible name when used as a landmark. */
  "aria-label"?: string;
  /** Element ID labelling this card when used as a landmark. */
  "aria-labelledby"?: string;
  /** Caption-style header (dashboard charts, KPI tiles). */
  quietTitle?: boolean;
  /** Stretch to fill grid cell height. */
  fillHeight?: boolean;
}

/**
 * Design-system surface — MUI Card structure + token borders/shadows + light motion.
 * Tailwind only for spacing tweaks the theme cannot express cleanly.
 */
export function SurfaceCard({
  children,
  className,
  contentClassName,
  dense = false,
  title,
  action,
  disableContentPadding = false,
  interactive = true,
  enter = false,
  enterDelay = 0,
  quietTitle = false,
  fillHeight = false,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: SurfaceCardProps) {
  return (
    <Card
      elevation={0}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        "!rounded-lg !border !border-solid !border-outline-variant/35 !bg-card/95 !shadow-card backdrop-blur-sm",
        "min-w-0 overflow-hidden",
        fillHeight && "flex h-full min-h-0 flex-col",
        dsMotionClassName({ interactive, enter, enterDelay }),
        className,
      )}
    >
      {title != null || action != null ? (
        <CardHeader
          title={title}
          action={action}
          className={cn(
            "!px-3 !pb-2 !pt-3 sm:!px-card-pad sm:!pt-card-pad",
            quietTitle && "!pb-1.5",
          )}
          slotProps={{
            title: {
              className: quietTitle
                ? "!text-xs !font-medium !normal-case !tracking-normal !text-on-surface-variant"
                : "!text-sm !font-semibold !text-brand-deep",
            },
            action: {
              className: "!m-0 !self-center",
            },
          }}
        />
      ) : null}
      {disableContentPadding ? (
        children
      ) : (
        <CardContent
          className={cn(
            "!p-0",
            dense
              ? "!px-3 !py-3 sm:!px-card-pad sm:!py-3"
              : "!px-3 !py-3 sm:!px-card-pad sm:!py-card-pad",
            title != null && "!pt-1",
            fillHeight && "!flex min-h-0 flex-1 flex-col",
            contentClassName,
          )}
        >
          {children}
        </CardContent>
      )}
    </Card>
  );
}

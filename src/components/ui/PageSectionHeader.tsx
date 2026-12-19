"use client";

import type { ElementType, ReactNode } from "react";

import Box from "@mui/material/Box";

import { DS_SPACING, SHELL_LAYOUT } from "@constants";

import { cn } from "@utils/cn";

import { Stack } from "./Stack";
import { Text } from "./Text";

export interface PageSectionHeaderProps {
  /** Mobile screen title; hide on `md+` when TopBar shows the page name (`titleClassName="md:hidden"`). */
  title?: string;
  titleId?: string;
  titleComponent?: ElementType;
  titleClassName?: string;
  /** Muted subtitle — full width on desktop, stacks above title on mobile. */
  description?: ReactNode;
  /** Primary/secondary actions; compose `*Mobile` / `*Desktop` with `MobileOnly` / `DesktopOnly` when needed. */
  actions?: ReactNode;
  className?: string;
}

function PageSectionHeaderDescription({ description }: { description: ReactNode }) {
  if (typeof description === "string") {
    return (
      <Text
        variant="caption"
        color="muted"
        className={SHELL_LAYOUT.PAGE_SECTION_SUBTITLE_CLASS}
      >
        {description}
      </Text>
    );
  }
  return <>{description}</>;
}

/**
 * Unified page chrome: description + action toolbar (desktop) and title row (mobile).
 * Used by `Section` (`pageToolbarHeader`) and any screen that needs the same layout.
 */
export function PageSectionHeader({
  title,
  titleId,
  titleComponent,
  titleClassName,
  description,
  actions,
  className,
}: PageSectionHeaderProps) {
  const titleNode = title ? (
    <Text
      variant="subtitle"
      component={titleComponent ?? "h1"}
      id={titleId}
      truncate
      className={titleClassName}
    >
      {title}
    </Text>
  ) : null;

  const descriptionNode = description ? (
    <PageSectionHeaderDescription description={description} />
  ) : null;

  const desktopActions = actions ? (
    <div
      className={cn(
        SHELL_LAYOUT.DESKTOP_TOOLBAR_ROW_CLASS,
        "w-full min-w-0 flex-wrap justify-end gap-y-2",
      )}
    >
      <Box
        className={cn(
          SHELL_LAYOUT.DESKTOP_TOOLBAR_ACTIONS_CLASS,
          "flex-wrap justify-end",
        )}
      >
        {actions}
      </Box>
    </div>
  ) : null;

  return (
    <div className={cn("min-w-0 w-full", className)}>
      <div className="md:hidden">
        <Stack
          direction="row"
          spacing={DS_SPACING.INLINE}
          alignItems="flex-start"
          justifyContent="space-between"
          fullWidth
        >
          <Stack spacing={DS_SPACING.TIGHT} className="min-w-0 flex-1">
            {descriptionNode}
            {titleNode}
          </Stack>
          {actions ? (
            <Box className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              {actions}
            </Box>
          ) : null}
        </Stack>
      </div>

      <div className="hidden md:block">
        <Stack spacing={1.25} fullWidth className="min-w-0">
          {descriptionNode}
          {desktopActions}
        </Stack>
      </div>
    </div>
  );
}
"use client";

import type { ElementType, ReactNode } from "react";

import Box from "@mui/material/Box";

import { DS_SPACING } from "@constants";

import { cn } from "@utils/cn";

import { dsMotionClassName, type DsMotionProps } from "./dsMotion";
import { PageSectionHeader } from "./PageSectionHeader";
import { Stack } from "./Stack";
import { Text } from "./Text";

export interface SectionProps extends DsMotionProps {
  /** Body content. Omit for header-only page titles (avoids phantom stack gaps). */
  children?: ReactNode;
  className?: string;
  /** Optional section heading. */
  title?: string;
  titleId?: string;
  /** Element for the title (e.g. `h1` on mobile self-header screens). */
  titleComponent?: ElementType;
  /** Extra classes on the title (e.g. `md:hidden` when TopBar owns the page title). */
  titleClassName?: string;
  /** Muted label above title (e.g. period). Prefer `description` on {@link PageSectionHeader}. */
  eyebrow?: ReactNode;
  /** Alias for `eyebrow` when using {@link PageSectionHeader} via `pageToolbarHeader`. */
  description?: ReactNode;
  /** Sentence-case section heading (e.g. Analytics tab blocks). */
  quietTitle?: boolean;
  /** Actions aligned with the heading row. */
  actions?: ReactNode;
  /**
   * Page-level header layout ({@link PageSectionHeader}): subtitle, then action toolbar on `md+`.
   */
  pageToolbarHeader?: boolean;
  component?: "section" | "div";
}

/**
 * Page section with built-in responsive spacing between heading and body.
 */
export function Section({
  children,
  className,
  title,
  titleId,
  titleComponent,
  titleClassName,
  eyebrow,
  description,
  quietTitle = false,
  actions,
  pageToolbarHeader = false,
  component = "section",
  interactive = false,
  enter = false,
  enterDelay = 0,
}: SectionProps) {
  const headerDescription = description ?? eyebrow;
  const hasHeader = Boolean(title || headerDescription || actions);
  const hasBody = children != null && children !== false;

  const titleNode = title ? (
    <Text
      variant={quietTitle ? "section" : "subtitle"}
      component={titleComponent ?? (quietTitle ? "h2" : undefined)}
      id={titleId}
      truncate
      className={titleClassName}
    >
      {title}
    </Text>
  ) : null;

  const eyebrowNode = headerDescription ? (
    typeof headerDescription === "string" ? (
      <Text variant="caption" className="text-sm leading-snug" truncate>
        {headerDescription}
      </Text>
    ) : (
      headerDescription
    )
  ) : null;

  const actionsNode = actions ? (
    <Box className="flex min-w-0 flex-wrap items-center gap-2">{actions}</Box>
  ) : null;

  const defaultHeaderRow = (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={DS_SPACING.INLINE}
      alignItems={{ xs: "stretch", sm: "flex-end" }}
      justifyContent="space-between"
      fullWidth
    >
      <Stack spacing={DS_SPACING.TIGHT} className="min-w-0" fullWidth>
        {eyebrowNode}
        {titleNode}
      </Stack>
      {actionsNode}
    </Stack>
  );

  const headerRow = pageToolbarHeader ? (
    <PageSectionHeader
      title={title}
      titleId={titleId}
      titleComponent={titleComponent}
      titleClassName={titleClassName}
      description={headerDescription}
      actions={actions}
    />
  ) : (
    defaultHeaderRow
  );

  return (
    <Box
      component={component}
      className={cn("min-w-0 w-full", dsMotionClassName({ interactive, enter, enterDelay }), className)}
    >
      {hasHeader && !hasBody ? (
        headerRow
      ) : (
        <Stack spacing={DS_SPACING.SECTION} fullWidth>
          {hasHeader ? headerRow : null}
          {children}
        </Stack>
      )}
    </Box>
  );
}
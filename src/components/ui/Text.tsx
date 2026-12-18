"use client";

import type { ElementType, ReactNode } from "react";

import MuiTypography, { type TypographyProps as MuiTypographyProps } from "@mui/material/Typography";

import { FONT_NUMERIC } from "@constants";

import { cn } from "@utils/cn";

import type { UiA11yProps } from "./uiA11yProps";

export type TextVariant =
  | "display"
  | "title"
  | "subtitle"
  | "section"
  | "body"
  | "label"
  | "caption"
  | "numeric"
  | "amount";

export interface TextProps extends UiA11yProps {
  variant?: TextVariant;
  children: ReactNode;
  className?: string;
  component?: ElementType;
  color?: "default" | "muted" | "primary" | "income" | "expense" | "inherit";
  /** Truncate with ellipsis. */
  truncate?: boolean;
  id?: string;
}

const VARIANT_MAP: Record<
  TextVariant,
  { mui: NonNullable<MuiTypographyProps["variant"]>; className: string }
> = {
  /** Prefer body/subtitle MUI slots so Emotion heading scales do not override Tailwind. */
  display: {
    mui: "h3",
    className: "!text-2xl !font-bold !leading-tight tracking-tight md:!text-display",
  },
  /** Page / screen titles (TopBar, PageHeader) — ~18px, not display-scale. */
  title: {
    mui: "subtitle1",
    className: "!text-lg !font-semibold !leading-snug tracking-tight text-brand-deep",
  },
  /** Section headings — same ~18px scale for consistent page rhythm. */
  subtitle: {
    mui: "subtitle2",
    className: "!text-lg !font-semibold !leading-snug tracking-tight text-brand-deep",
  },
  /** In-page blocks (Profile, Analytics) — Geist semibold, no overline label styling. */
  section: {
    mui: "subtitle2",
    className:
      "!text-base !font-semibold !leading-snug !tracking-tight text-brand-deep md:!text-[1.0625rem]",
  },
  body: { mui: "body1", className: "text-sm text-brand-deep md:text-base" },
  label: { mui: "overline", className: "text-label font-medium tracking-wide text-on-surface-variant" },
  caption: { mui: "caption", className: "text-xs text-on-surface-variant" },
  numeric: {
    mui: "h4",
    className: `${FONT_NUMERIC.CLASS_DISPLAY} !font-numeric !text-xl !leading-none md:!text-display`,
  },
  amount: {
    mui: "body1",
    className: `${FONT_NUMERIC.CLASS_AMOUNT} !font-numeric !text-sm !leading-tight md:!text-base`,
  },
};

const COLOR_CLASS: Record<NonNullable<TextProps["color"]>, string> = {
  default: "text-brand-deep",
  muted: "text-on-surface-variant",
  primary: "text-primary-main",
  income: "text-income",
  expense: "text-expense",
  inherit: "",
};

/**
 * Design-system typography — MUI Typography structure + Tailwind token paint.
 */
export function Text({
  variant = "body",
  children,
  className,
  component,
  color = "default",
  truncate = false,
  id,
  role,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-live": ariaLive,
  "aria-atomic": ariaAtomic,
  "aria-busy": ariaBusy,
  "aria-hidden": ariaHidden,
  "aria-current": ariaCurrent,
  "aria-checked": ariaChecked,
  "aria-expanded": ariaExpanded,
  "aria-controls": ariaControls,
  "aria-selected": ariaSelected,
  "aria-pressed": ariaPressed,
}: TextProps) {
  const mapped = VARIANT_MAP[variant];
  const resolvedComponent: ElementType =
    component ??
    (variant === "section" ? "h2" : variant === "label" || variant === "caption" ? "p" : "span");

  return (
    <MuiTypography
      id={id}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={ariaDescribedby}
      aria-live={ariaLive}
      aria-atomic={ariaAtomic}
      aria-busy={ariaBusy}
      aria-hidden={ariaHidden}
      aria-current={ariaCurrent}
      aria-checked={ariaChecked}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-selected={ariaSelected}
      aria-pressed={ariaPressed}
      variant={mapped.mui}
      component={resolvedComponent}
      className={cn(
        mapped.className,
        color !== "inherit" ? COLOR_CLASS[color] : null,
        truncate && "truncate",
        className,
      )}
    >
      {children}
    </MuiTypography>
  );
}

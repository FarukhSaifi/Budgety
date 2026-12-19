"use client";

import { createTheme, type Theme } from "@mui/material/styles";
import type {} from "@mui/x-date-pickers/themeAugmentation";

import { BREAKPOINTS, RESPONSIVE } from "@constants";

import {
  CSS_COLOR_TOKENS,
  CSS_FONT_TOKENS,
  CSS_RADIUS_TOKENS,
  CSS_SHADOW_TOKENS,
  readCssVar,
} from "@lib/designTokens";

import type { ResolvedTheme } from "@/lib/theme";

const LIGHT_FALLBACKS = {
  primary: "#4343d5",
  primaryContainer: "#5d5fef",
  onPrimary: "#ffffff",
  surface: "#faf8ff",
  card: "#ffffff",
  onSurface: "#131b2e",
  onSurfaceVariant: "#464555",
  outline: "#767586",
  outlineVariant: "#c7c4d7",
  error: "#dc2626",
} as const;

const DARK_FALLBACKS = {
  primary: "#c1c1ff",
  primaryContainer: "#5d5fef",
  onPrimary: "#0e0e0f",
  surface: "#131314",
  card: "#1f1e1f",
  onSurface: "#e5e2e3",
  onSurfaceVariant: "#c4d0d1",
  outline: "#849495",
  outlineVariant: "#3b494b",
  error: "#ffb4ab",
} as const;

export interface CreateBudgetyMuiThemeOptions {
  /**
   * Read computed CSS variables. Keep false for SSR and the hydration render:
   * the server has no document, and the browser may serialize `#ffffff` as `#fff`,
   * which changes Emotion class names and breaks hydration.
   */
  readLiveCssVars?: boolean;
}

/**
 * Budgety MUI theme mapped from CSS tokens (globals.css → designTokens).
 * App-wide for interactive MUI widgets; Tailwind owns layout + best-to-best paint.
 */
export function createBudgetyMuiTheme(
  mode: ResolvedTheme,
  options: CreateBudgetyMuiThemeOptions = {},
): Theme {
  const fb = mode === "dark" ? DARK_FALLBACKS : LIGHT_FALLBACKS;
  const readLiveCssVars = options.readLiveCssVars === true;
  const token = (name: string, fallback: string) =>
    readLiveCssVars ? readCssVar(name, fallback) : fallback;

  const primary = token("--color-primary", fb.primary);
  const primaryContainer = token("--color-primary-container", fb.primaryContainer);
  const onPrimary = token("--color-on-primary", fb.onPrimary);
  const surface = token("--color-surface", fb.surface);
  const card = token("--color-card", fb.card);
  const onSurface = token("--color-on-surface", fb.onSurface);
  const onSurfaceVariant = token("--color-on-surface-variant", fb.onSurfaceVariant);
  const outline = token("--color-outline", fb.outline);
  const outlineVariant = token("--color-outline-variant", fb.outlineVariant);
  const error = token("--color-error", fb.error);

  const elevatedPaper = {
    borderRadius: CSS_RADIUS_TOKENS.MD,
    boxShadow: CSS_SHADOW_TOKENS.ELEVATED,
    border: `1px solid ${outlineVariant}`,
    backgroundImage: "none",
    backgroundColor: card,
  } as const;

  const numericTypeface = {
    fontFamily: CSS_FONT_TOKENS.NUMERIC,
    fontVariantNumeric: "tabular-nums" as const,
  };

  const dialogActionButtons = {
    padding: "14px 20px calc(16px + env(safe-area-inset-bottom, 0px))",
    gap: 10,
    flexDirection: "column-reverse" as const,
    [`@media (min-width: ${BREAKPOINTS.SM}px)`]: {
      flexDirection: "row" as const,
      justifyContent: "flex-end",
      paddingBottom: 16,
    },
    "& .MuiButton-root": {
      margin: 0,
      minHeight: RESPONSIVE.TOUCH_TARGET_MIN_PX,
      fontWeight: 600,
      width: "100%",
      [`@media (min-width: ${BREAKPOINTS.SM}px)`]: {
        width: "auto",
        minWidth: 96,
      },
    },
    "& .MuiButton-root:first-of-type:not(:only-child)": {
      border: `1px solid ${outlineVariant}`,
      color: onSurface,
      backgroundColor: card,
      "&:hover": {
        backgroundColor: surface,
      },
    },
    "& .MuiButton-root:last-of-type:not(:only-child)": {
      backgroundColor: primaryContainer,
      color: onPrimary,
      boxShadow: "none",
      "&:hover": {
        filter: "brightness(0.95)",
      },
    },
  } as const;

  const theme = createTheme({
    palette: {
      mode,
      primary: {
        main: primary,
        dark: primaryContainer,
        contrastText: onPrimary,
      },
      error: { main: error },
      background: {
        default: surface,
        paper: card,
      },
      text: {
        primary: onSurface,
        secondary: onSurfaceVariant,
      },
      divider: outlineVariant,
    },
    typography: {
      fontFamily: CSS_FONT_TOKENS.SANS,
      button: { textTransform: "none", fontWeight: 600 },
    },
    shape: {
      /** Matches `--radius-md` (0.75rem ≈ 12px). */
      borderRadius: 12,
    },
    components: {
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: CSS_RADIUS_TOKENS.MD,
            backgroundColor: card,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: outlineVariant,
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: outline,
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: CSS_COLOR_TOKENS.PRIMARY,
            },
          },
          input: {
            paddingTop: 10,
            paddingBottom: 10,
            /* 16px on small screens avoids iOS focus zoom; compact from md up. */
            fontSize: "1rem",
            minHeight: 44,
            [`@media (min-width: ${BREAKPOINTS.MD}px)`]: {
              fontSize: "0.875rem",
              minHeight: 0,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: CSS_RADIUS_TOKENS.MD,
            boxShadow: CSS_SHADOW_TOKENS.ELEVATED,
            backgroundImage: "none",
          },
        },
      },
      MuiCard: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            borderRadius: CSS_RADIUS_TOKENS.LG,
            backgroundImage: "none",
            backgroundColor: card,
            border: `1px solid ${outlineVariant}`,
            boxShadow: CSS_SHADOW_TOKENS.CARD,
          },
        },
      },
      MuiCardContent: {
        styleOverrides: {
          root: {
            "&:last-child": {
              paddingBottom: undefined,
            },
          },
        },
      },
      MuiCardHeader: {
        styleOverrides: {
          root: {
            paddingBottom: 8,
          },
          title: {
            fontWeight: 700,
            color: onSurface,
          },
        },
      },
      MuiPopover: {
        styleOverrides: {
          paper: elevatedPaper,
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: elevatedPaper,
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            fontSize: "0.875rem",
            "&.Mui-selected": {
              backgroundColor: "color-mix(in srgb, var(--color-primary) 14%, transparent)",
              color: onSurface,
            },
            "&.Mui-selected:hover": {
              backgroundColor: "color-mix(in srgb, var(--color-primary) 20%, transparent)",
            },
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            ...elevatedPaper,
            borderRadius: CSS_RADIUS_TOKENS.LG,
          },
        },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: dialogActionButtons,
        },
      },
      MuiPickersLayout: {
        styleOverrides: {
          actionBar: dialogActionButtons,
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontWeight: 600,
            color: onSurface,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          size: "medium",
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: CSS_RADIUS_TOKENS.MD,
            minWidth: 0,
            textTransform: "none",
          },
          sizeMedium: {
            minHeight: RESPONSIVE.TOUCH_TARGET_MIN_PX,
            padding: "10px 16px",
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            minWidth: 0,
            minHeight: 0,
          },
        },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: {
            backgroundColor: "color-mix(in srgb, var(--color-surface-container) 88%, transparent)",
          },
          wave: {
            "&::after": {
              background:
                "linear-gradient(90deg, transparent, color-mix(in srgb, var(--color-card) 55%, transparent), transparent)",
            },
          },
        },
      },
    },
  });

  /**
   * MUI X DatePicker slots are outside core `Components` typings without augmentation.
   * Apply banking numeric face to field values + day/year grid (portal calendars).
   */
  Object.assign(theme.components ?? {}, {
    MuiPickersOutlinedInput: {
      styleOverrides: {
        root: numericTypeface,
        input: numericTypeface,
      },
    },
    MuiPickersInputBase: {
      styleOverrides: {
        root: numericTypeface,
        sectionsContainer: numericTypeface,
      },
    },
    MuiPickersDay: {
      styleOverrides: {
        root: numericTypeface,
      },
    },
    MuiPickersYear: {
      styleOverrides: {
        yearButton: numericTypeface,
      },
    },
  });

  return theme;
}

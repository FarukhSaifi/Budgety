"use client";

import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";

import { ThemeProvider as MuiThemeProvider } from "@mui/material/styles";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";

import { useTheme } from "@components/providers/ThemeProvider";

import { createBudgetyMuiTheme } from "@lib/muiTheme";

import type { ResolvedTheme } from "@/lib/theme";

/**
 * App-wide MUI ThemeProvider + dayjs LocalizationProvider (P0 dual-stack).
 * Token theme for DatePicker, Dialog, Menu, Skeleton, etc.
 * Visual craft still uses Tailwind; nested under app ThemeProvider for light/dark.
 */
export function MuiDatePickerProvider({ children }: { children: ReactNode }) {
  const { resolved } = useTheme();
  /**
   * SSR + first paint use light fallbacks so Emotion class names match hydration.
   * Live CSS variables and the stored theme apply after that frame.
   */
  const [muiMode, setMuiMode] = useState<ResolvedTheme>("light");
  const [readLiveCssVars, setReadLiveCssVars] = useState(false);

  useLayoutEffect(() => {
    setMuiMode(resolved);
    setReadLiveCssVars(true);
  }, [resolved]);

  const theme = useMemo(
    () => createBudgetyMuiTheme(muiMode, { readLiveCssVars }),
    [muiMode, readLiveCssVars],
  );

  return (
    <MuiThemeProvider theme={theme}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>{children}</LocalizationProvider>
    </MuiThemeProvider>
  );
}
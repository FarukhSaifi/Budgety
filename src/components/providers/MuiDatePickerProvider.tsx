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
   * SSR + first paint use a stable theme so Emotion class names match hydration.
   * OS / stored preference applies on the next layout frame (Tailwind tokens already FOUC-synced).
   */
  const [muiMode, setMuiMode] = useState<ResolvedTheme>("light");

  useLayoutEffect(() => {
    setMuiMode(resolved);
  }, [resolved]);

  const theme = useMemo(() => createBudgetyMuiTheme(muiMode), [muiMode]);

  return (
    <MuiThemeProvider theme={theme}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>{children}</LocalizationProvider>
    </MuiThemeProvider>
  );
}
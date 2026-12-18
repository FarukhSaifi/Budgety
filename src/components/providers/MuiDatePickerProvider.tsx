"use client";

import { useMemo, type ReactNode } from "react";

import { ThemeProvider as MuiThemeProvider } from "@mui/material/styles";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";

import { useTheme } from "@components/providers/ThemeProvider";

import { createBudgetyMuiTheme } from "@lib/muiTheme";

/**
 * MUI ThemeProvider + dayjs LocalizationProvider for Budgety Clarity.
 * Consumes CSS tokens via createBudgetyMuiTheme (DatePicker, Dialog, Menu).
 * Nested under the app ThemeProvider so palette tracks light/dark (`html.dark`).
 */
export function MuiDatePickerProvider({ children }: { children: ReactNode }) {
  const { resolved } = useTheme();
  const theme = useMemo(() => createBudgetyMuiTheme(resolved), [resolved]);

  return (
    <MuiThemeProvider theme={theme}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>{children}</LocalizationProvider>
    </MuiThemeProvider>
  );
}

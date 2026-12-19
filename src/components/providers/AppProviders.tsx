"use client";

import type { ReactNode } from "react";

import { ErrorBoundary } from "@common";

import { ToastHost } from "@ui";

import AuthBootstrap from "@components/providers/AuthBootstrap";
import { MuiDatePickerProvider } from "@components/providers/MuiDatePickerProvider";
import { ThemeProvider, useTheme } from "@components/providers/ThemeProvider";

import { AuthProvider } from "@context/AuthContext";
import ReduxProvider from "@store/ReduxProvider";

function ThemedToasts() {
  const { resolved } = useTheme();
  return <ToastHost theme={resolved === "dark" ? "dark" : "light"} />;
}

/**
 * Client provider tree:
 * ErrorBoundary → Redux → app ThemeProvider → MUI token theme (DatePicker/dialogs) →
 * auth/Firestore bootstrap → auth context → app.
 */
export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <ReduxProvider>
        <ThemeProvider>
          <MuiDatePickerProvider>
            <AuthBootstrap>
              <AuthProvider>
                {children}
                <ThemedToasts />
              </AuthProvider>
            </AuthBootstrap>
          </MuiDatePickerProvider>
        </ThemeProvider>
      </ReduxProvider>
    </ErrorBoundary>
  );
}

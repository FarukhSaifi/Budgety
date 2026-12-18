"use client";

import type { ReactNode } from "react";

import Alert, { type AlertColor } from "@mui/material/Alert";

import { cn } from "@utils/cn";

export interface BudgetyToastContentProps {
  message: ReactNode;
  severity?: AlertColor;
  className?: string;
}

/** MUI Alert surface for react-toastify — structure + a11y from MUI, tokens via theme/globals. */
export function BudgetyToastContent({
  message,
  severity = "info",
  className,
}: BudgetyToastContentProps) {
  return (
    <Alert
      severity={severity}
      variant="outlined"
      className={cn(
        "!m-0 !w-full !min-w-0 !max-w-none !items-center !rounded-lg !border-outline-variant/45 !bg-card/98 !py-2 !px-3 !text-sm !font-medium !text-brand-deep !shadow-elevated backdrop-blur-md",
        "[&_.MuiAlert-message]:min-w-0 [&_.MuiAlert-message]:flex-1 [&_.MuiAlert-message]:overflow-hidden",
        severity === "success" && "!border-income/40",
        severity === "error" && "!border-expense/40",
        severity === "warning" && "!border-warning/45",
        severity === "info" && "!border-primary-main/35",
        className,
      )}
    >
      <span className="block min-w-0 break-words leading-snug">{message}</span>
    </Alert>
  );
}
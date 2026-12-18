"use client";

import type { ReactNode } from "react";

import Box from "@mui/material/Box";
import MuiDrawer from "@mui/material/Drawer";

import { cn } from "@utils/cn";

import { GLASS_SURFACE_CLASS } from "./glass";

export interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  anchor?: "left" | "right";
  /** Panel width (default 20rem). */
  width?: number | string;
  className?: string;
  /** Accessible name for the dialog surface. */
  "aria-label"?: string;
}

/**
 * MUI Drawer + Budgety glass panel — use for side sheets (nav, filters).
 */
export function SideDrawer({
  open,
  onClose,
  children,
  anchor = "left",
  width = "min(100%, 20rem)",
  className,
  "aria-label": ariaLabel,
}: SideDrawerProps) {
  return (
    <MuiDrawer
      anchor={anchor}
      open={open}
      onClose={onClose}
      slotProps={{
        root: { keepMounted: true },
        paper: {
          className: cn(GLASS_SURFACE_CLASS, "!shadow-elevated !rounded-none", className),
          sx: { width, maxWidth: "100vw" },
          role: "dialog",
          "aria-modal": true,
          "aria-label": ariaLabel,
        },
      }}
    >
      <Box className="flex h-full min-h-0 flex-col overflow-hidden">{children}</Box>
    </MuiDrawer>
  );
}
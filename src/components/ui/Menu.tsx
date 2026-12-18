"use client";

import type { ReactNode } from "react";

import MuiMenu, { type MenuProps as MuiMenuProps } from "@mui/material/Menu";
import MuiMenuItem, { type MenuItemProps } from "@mui/material/MenuItem";

import { cn } from "@utils/cn";

import { GLASS_SURFACE_CLASS } from "./glass";

export type MenuProps = MuiMenuProps;

export function Menu({ slotProps, ...props }: MenuProps) {
  const paperSlot = slotProps?.paper;
  const paperClassName =
    paperSlot && typeof paperSlot === "object" && "className" in paperSlot
      ? (paperSlot.className as string | undefined)
      : undefined;

  return (
    <MuiMenu
      {...props}
      slotProps={{
        ...slotProps,
        paper: {
          ...paperSlot,
          className: cn(
            GLASS_SURFACE_CLASS,
            "!mt-1 !max-h-[min(70vh,24rem)] !overflow-y-auto !rounded-lg !py-1 !shadow-elevated",
            paperClassName,
          ),
          elevation: 0,
        },
      }}
    />
  );
}

export function MenuItem({ className, ...props }: MenuItemProps) {
  return (
    <MuiMenuItem
      {...props}
      className={cn(
        "!min-h-11 !text-sm !text-brand-deep hover:!bg-surface-low focus:!bg-surface-low",
        className,
      )}
    />
  );
}

export type SimpleMenuItem = {
  id: string;
  label: ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
};
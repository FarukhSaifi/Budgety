"use client";

import type { ReactNode } from "react";

import Box from "@mui/material/Box";

import { cn } from "@utils/cn";

import { Stack } from "./Stack";

export interface ListProps {
  children: ReactNode;
  className?: string;
  /** MUI-style divider between items */
  divided?: boolean;
  component?: "ul" | "ol";
}

export function List({ children, className, divided = true, component = "ul" }: ListProps) {
  return (
    <Stack
      component={component}
      spacing={0}
      fullWidth
      className={cn(
        "m-0 list-none p-0",
        divided && "[&>*+*]:border-t [&>*+*]:border-outline-variant/35",
        className,
      )}
    >
      {children}
    </Stack>
  );
}

export interface ListItemProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
}

export function ListItem({ children, className, onClick, interactive }: ListItemProps) {
  const Comp = onClick ? "button" : "li";
  return (
    <Box
      component={Comp}
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full min-w-0 items-center gap-3 px-0 py-3 text-left",
        (interactive || onClick) && "interactive-row cursor-pointer",
        className,
      )}
    >
      {children}
    </Box>
  );
}
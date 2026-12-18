"use client";

import type { ReactNode } from "react";

import Box from "@mui/material/Box";

import { Stack } from "./Stack";
import { Text } from "./Text";

export type KeyValueRow = {
  id: string;
  label: ReactNode;
  value: ReactNode;
  /** Emphasize value (e.g. amounts). */
  mono?: boolean;
};

export interface KeyValueListProps {
  rows: KeyValueRow[];
  dense?: boolean;
  className?: string;
}

export function KeyValueList({ rows, dense, className }: KeyValueListProps) {
  return (
    <Stack spacing={dense ? 1 : 1.5} className={className} fullWidth>
      {rows.map((row) => (
        <Box
          key={row.id}
          className="flex min-w-0 items-start justify-between gap-3 border-b border-outline-variant/25 pb-2 last:border-0 last:pb-0"
        >
          <Text variant="caption" color="muted" className="min-w-0 shrink-0">
            {row.label}
          </Text>
          <Text
            variant="body"
            component="span"
            className={row.mono ? "!font-numeric !text-sm !font-semibold tabular-nums" : "!text-sm !font-medium"}
          >
            {row.value}
          </Text>
        </Box>
      ))}
    </Stack>
  );
}
"use client";

import type { ReactNode } from "react";

import Box from "@mui/material/Box";

import { Stack } from "./Stack";
import { SurfaceCard } from "./SurfaceCard";
import { Text } from "./Text";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <SurfaceCard
      interactive={false}
      className={className}
      contentClassName="!py-10 !px-6 text-center"
      aria-label={title}
    >
      <Stack spacing={2} alignItems="center" fullWidth>
        {icon ? (
          <Box className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft/80 text-primary-main">
            {icon}
          </Box>
        ) : null}
        <Text variant="subtitle" component="p">
          {title}
        </Text>
        {description ? (
          <Text variant="caption" className="max-w-sm">
            {description}
          </Text>
        ) : null}
        {action ? <Box className="pt-1">{action}</Box> : null}
      </Stack>
    </SurfaceCard>
  );
}
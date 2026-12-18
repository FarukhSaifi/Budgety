"use client";

import type { ReactNode } from "react";

import { ErrorIcon } from "@components/icons";

import { Button } from "./Button";
import { Stack } from "./Stack";
import { SurfaceCard } from "./SurfaceCard";
import { Text } from "./Text";

export interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel = "Try again",
  action,
  className,
}: ErrorStateProps) {
  return (
    <SurfaceCard
      interactive={false}
      className={className}
      contentClassName="!py-8 !px-5 text-center"
      aria-live="polite"
    >
      <Stack spacing={2} alignItems="center" fullWidth>
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-expense-soft text-expense">
          <ErrorIcon className="h-5 w-5" aria-hidden />
        </span>
        <Text variant="subtitle" component="p">
          {title}
        </Text>
        {description ? (
          <Text variant="caption" className="max-w-md">
            {description}
          </Text>
        ) : null}
        {onRetry ? (
          <Button size="sm" variant="outline" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : null}
        {action}
      </Stack>
    </SurfaceCard>
  );
}
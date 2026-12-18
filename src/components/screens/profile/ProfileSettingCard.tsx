"use client";

import type { ReactNode } from "react";

import { Stack, SurfaceCard, Text } from "@ui";

import { ChevronRightIcon } from "@components/icons";
import type { IconComponent } from "@components/icons";

import { cn } from "@utils/cn";

export interface ProfileSettingCardProps {
  icon: IconComponent;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  onClick?: () => void;
  iconClassName?: string;
  className?: string;
}

/** Desktop profile shortcut — icon, copy, and chevron in a tappable card. */
export function ProfileSettingCard({
  icon: Icon,
  title,
  subtitle,
  badge,
  onClick,
  iconClassName,
  className,
}: ProfileSettingCardProps) {
  const interactive = Boolean(onClick);

  const body = (
    <Stack spacing={1.25} fullWidth className="min-w-0">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1} fullWidth>
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            iconClassName ?? "bg-surface-low text-brand-deep",
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        {interactive ? <ChevronRightIcon className="mt-0.5 h-5 w-5 shrink-0 text-on-surface-variant" aria-hidden /> : null}
      </Stack>
      <Stack spacing={0.35} className="min-w-0">
        <Stack direction="row" alignItems="center" spacing={1} className="min-w-0">
          <Text variant="body" truncate className="!text-sm !font-semibold">
            {title}
          </Text>
          {badge}
        </Stack>
        {subtitle ? (
          <Text variant="caption" color="muted" className="line-clamp-2 leading-snug">
            {subtitle}
          </Text>
        ) : null}
      </Stack>
    </Stack>
  );

  const card = (
    <SurfaceCard
      dense
      interactive={false}
      fillHeight
      className={cn(
        "h-full min-h-[7.25rem] !border-outline-variant/40",
        interactive && "transition-colors group-hover/card:border-primary-main/25 group-hover/card:bg-surface-low/30",
        className,
      )}
    >
      {body}
    </SurfaceCard>
  );

  if (!interactive) {
    return card;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group/card h-full w-full min-w-0 rounded-lg text-left outline-none",
        "transition-transform duration-fast ease-standard hover:scale-[1.01] active:scale-[0.99]",
        "focus-visible:ring-2 focus-visible:ring-primary-main/35 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
      )}
    >
      {card}
    </button>
  );
}
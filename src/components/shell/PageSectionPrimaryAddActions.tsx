"use client";

import { RESPONSIVE } from "@constants";

import { DesktopOnly, MobileOnly, Stack } from "@ui";

import { IconButton } from "@ui/icons";

import { AddIcon } from "@components/icons";

import { cn } from "@utils/cn";

import { MobileShellMenuButton } from "./ShellMobileNav";
import { ShellPrimaryCtaButton } from "./ShellPrimaryCtaButton";

export interface PageSectionPrimaryAddActionsProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Standard page Section header actions: mobile menu + FAB-style add, desktop elevated primary CTA.
 */
export function PageSectionPrimaryAddActions({
  label,
  onClick,
  disabled = false,
}: PageSectionPrimaryAddActionsProps) {
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <MobileOnly>
        <MobileShellMenuButton />
        <IconButton
          type="button"
          onClick={onClick}
          icon={AddIcon}
          disabled={disabled}
          className={cn(
            "rounded-full bg-primary-main text-white shadow-sm disabled:opacity-50",
            RESPONSIVE.TOUCH_TARGET_CLASS,
          )}
          aria-label={label}
        />
      </MobileOnly>
      <DesktopOnly>
        <ShellPrimaryCtaButton label={label} onClick={onClick} disabled={disabled} />
      </DesktopOnly>
    </Stack>
  );
}
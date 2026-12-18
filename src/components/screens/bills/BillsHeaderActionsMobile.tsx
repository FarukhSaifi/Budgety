"use client";

import { RESPONSIVE, UI_TEXT } from "@constants";

import { Stack } from "@ui";

import { SearchIcon } from "@components/icons";
import { MobileShellMenuButton } from "@components/shell/ShellMobileNav";

import { cn } from "@utils/cn";

export interface BillsHeaderActionsMobileProps {
  searchOpen: boolean;
  onToggleSearch: () => void;
}

export function BillsHeaderActionsMobile({
  searchOpen,
  onToggleSearch,
}: BillsHeaderActionsMobileProps) {
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <MobileShellMenuButton />
      <button
        type="button"
        onClick={onToggleSearch}
        className={cn(
          RESPONSIVE.TOUCH_TARGET_CLASS,
          "inline-flex items-center justify-center rounded-full transition-colors hover:bg-surface-container",
        )}
        aria-label={UI_TEXT.SEARCH_LABEL}
        aria-pressed={searchOpen}
      >
        <SearchIcon className="h-5 w-5 text-on-surface-variant" />
      </button>
    </Stack>
  );
}
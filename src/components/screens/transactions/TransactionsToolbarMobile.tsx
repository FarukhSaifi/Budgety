"use client";

import Box from "@mui/material/Box";

import { FONT_NUMERIC, SHELL_LAYOUT, UI_TEXT, VIEW_TYPE_LABELS, VIEW_TYPES } from "@constants";

import { PeriodShiftPill } from "@common";

import { Chip } from "@ui";

import { IconButton } from "@ui/icons";

import { AskBudgetyTrigger } from "@components/features/chat/AskBudgetyTrigger";
import {
  CalendarTodayIcon,
  ListAltIcon,
  SearchIcon,
} from "@components/icons";
import { MobileShellMenuButton } from "@components/shell/ShellMobileNav";

import { cn } from "@utils/cn";

import type { ViewType } from "@/types";

export interface TransactionsToolbarMobileProps {
  canShiftPeriod: boolean;
  periodLabel: string;
  onShiftPeriod: (delta: number) => void;
  shiftPrevLabel: string;
  shiftNextLabel: string;
  viewType: ViewType;
  onToggleListCalendar: () => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
}

export function TransactionsToolbarMobile({
  canShiftPeriod,
  periodLabel,
  onShiftPeriod,
  shiftPrevLabel,
  shiftNextLabel,
  viewType,
  onToggleListCalendar,
  searchOpen,
  onToggleSearch,
}: TransactionsToolbarMobileProps) {
  return (
    <Box component="header" className={SHELL_LAYOUT.MOBILE_TOOLBAR_ROW_CLASS}>
      <MobileShellMenuButton />
      <IconButton
        type="button"
        touchTarget={false}
        onClick={onToggleListCalendar}
        className={SHELL_LAYOUT.MOBILE_TOOLBAR_ICON_BTN_CLASS}
        aria-label={
          viewType === VIEW_TYPES.LIST
            ? VIEW_TYPE_LABELS[VIEW_TYPES.CALENDAR]
            : VIEW_TYPE_LABELS[VIEW_TYPES.LIST]
        }
      >
        {viewType === VIEW_TYPES.LIST ? (
          <CalendarTodayIcon className="h-5 w-5" />
        ) : (
          <ListAltIcon className="h-5 w-5" />
        )}
      </IconButton>

      <Box className={SHELL_LAYOUT.MOBILE_TOOLBAR_PERIOD_SLOT_CLASS}>
        {canShiftPeriod ? (
          <PeriodShiftPill
            size="xs"
            label={periodLabel}
            canShift={canShiftPeriod}
            onPrev={() => onShiftPeriod(-1)}
            onNext={() => onShiftPeriod(1)}
            prevLabel={shiftPrevLabel}
            nextLabel={shiftNextLabel}
            className={SHELL_LAYOUT.MOBILE_PERIOD_SHIFT_PILL_CLASS}
          />
        ) : (
          <Chip as="span" size="sm" tone="neutral" className="max-w-full">
            <span className={cn(FONT_NUMERIC.CLASS, "truncate text-xs font-semibold")}>{periodLabel}</span>
          </Chip>
        )}
      </Box>

      <IconButton
        type="button"
        touchTarget={false}
        onClick={onToggleSearch}
        className={cn(
          SHELL_LAYOUT.MOBILE_TOOLBAR_ICON_BTN_CLASS,
          searchOpen && "bg-primary-soft/70 text-primary-main",
        )}
        aria-label={UI_TEXT.SEARCH_LABEL}
        aria-pressed={searchOpen}
      >
        <SearchIcon className="h-5 w-5" />
      </IconButton>
      <AskBudgetyTrigger compact />
    </Box>
  );
}
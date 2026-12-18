"use client";

import { useRouter } from "next/navigation";

import {
  DESIGN_SYSTEM_UI,
  ICON_SYSTEM,
  SHELL_LAYOUT,
  UI_TEXT,
  VIEW_TYPE_LABELS,
  VIEW_TYPES,
} from "@constants";

import { APP_ROUTES } from "@constants/routes";

import { PeriodShiftPill } from "@common";

import { Button, Stack, Text } from "@ui";

import { IconButton } from "@ui/icons";

import {
  CalendarTodayIcon,
  CloudUploadIcon,
  ListAltIcon,
  SearchIcon,
} from "@components/icons";
import { PeriodPicker } from "@components/shell/PeriodPicker";
import { ShellPrimaryCtaButton } from "@components/shell/ShellPrimaryCtaButton";

import { cn } from "@utils/cn";

import type { ViewType } from "@/types";

export interface TransactionsToolbarDesktopProps {
  canShiftPeriod: boolean;
  periodLabel: string;
  onShiftPeriod: (delta: number) => void;
  shiftPrevLabel: string;
  shiftNextLabel: string;
  viewType: ViewType;
  onToggleListCalendar: () => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
  onAddTransaction: () => void;
}

export function TransactionsToolbarDesktop({
  canShiftPeriod,
  periodLabel,
  onShiftPeriod,
  shiftPrevLabel,
  shiftNextLabel,
  viewType,
  onToggleListCalendar,
  searchOpen,
  onToggleSearch,
  onAddTransaction,
}: TransactionsToolbarDesktopProps) {
  const router = useRouter();

  return (
    <Stack spacing={1.25} fullWidth className="motion-section-enter min-w-0">
      <Text variant="caption" color="muted">
        {UI_TEXT.VIEW_AND_MANAGE_TRANSACTIONS}
      </Text>
      <div className={cn(SHELL_LAYOUT.DESKTOP_TOOLBAR_ROW_CLASS, "w-full min-w-0")}>
        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          className={SHELL_LAYOUT.DESKTOP_TOOLBAR_PERIOD_CLASS}
        >
          {canShiftPeriod ? (
            <PeriodShiftPill
              size="sm"
              label={periodLabel}
              canShift={canShiftPeriod}
              onPrev={() => onShiftPeriod(-1)}
              onNext={() => onShiftPeriod(1)}
              prevLabel={shiftPrevLabel}
              nextLabel={shiftNextLabel}
              className="max-w-full min-w-0"
            />
          ) : (
            <PeriodPicker allowRange variant="chip" align="right" />
          )}
        </Stack>

        <div className={SHELL_LAYOUT.DESKTOP_TOOLBAR_ACTIONS_CLASS}>
          <div className={SHELL_LAYOUT.DESKTOP_TOOLBAR_ICON_TRACK_CLASS}>
            <IconButton
              type="button"
              touchTarget={false}
              onClick={onToggleListCalendar}
              className={cn(
                SHELL_LAYOUT.DESKTOP_TOOLBAR_ICON_BTN_CLASS,
                viewType === VIEW_TYPES.CALENDAR && SHELL_LAYOUT.DESKTOP_TOOLBAR_ICON_BTN_ACTIVE_CLASS,
              )}
              aria-label={
                viewType === VIEW_TYPES.LIST
                  ? VIEW_TYPE_LABELS[VIEW_TYPES.CALENDAR]
                  : VIEW_TYPE_LABELS[VIEW_TYPES.LIST]
              }
            >
              {viewType === VIEW_TYPES.LIST ? (
                <CalendarTodayIcon className={ICON_SYSTEM.SIZE_CLASS.xs} />
              ) : (
                <ListAltIcon className={ICON_SYSTEM.SIZE_CLASS.xs} />
              )}
            </IconButton>
            <IconButton
              type="button"
              touchTarget={false}
              onClick={onToggleSearch}
              className={cn(
                SHELL_LAYOUT.DESKTOP_TOOLBAR_ICON_BTN_CLASS,
                searchOpen && SHELL_LAYOUT.DESKTOP_TOOLBAR_ICON_BTN_ACTIVE_CLASS,
              )}
              aria-label={UI_TEXT.SEARCH_LABEL}
              aria-pressed={searchOpen}
            >
              <SearchIcon className={ICON_SYSTEM.SIZE_CLASS.xs} />
            </IconButton>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="shrink-0 whitespace-nowrap"
            onClick={() => router.push(APP_ROUTES.transactionsImport)}
            leftIcon={<CloudUploadIcon className={ICON_SYSTEM.SIZE_CLASS.xs} />}
            title={UI_TEXT.IMPORT_BANK_STATEMENT}
          >
            <span className="2xl:hidden">{DESIGN_SYSTEM_UI.IMPORT_STATEMENT_SHORT}</span>
            <span className="hidden 2xl:inline whitespace-nowrap">{UI_TEXT.IMPORT_BANK_STATEMENT}</span>
          </Button>
          <ShellPrimaryCtaButton
            label={UI_TEXT.ADD_TRANSACTION}
            onClick={onAddTransaction}
            className="shrink-0 whitespace-nowrap"
          />
        </div>
      </div>
    </Stack>
  );
}
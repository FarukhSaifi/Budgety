"use client";

import {
  ICON_SYSTEM,
  RESPONSIVE,
  SHELL_LAYOUT,
  UI_TEXT,
} from "@constants";

import { PageHeader, Stack } from "@ui";

import { CloseIcon, DeleteIcon, DownloadIcon, HelpOutlineIcon } from "@components/icons";

import { cn } from "@utils/cn";

export interface ImportMobilePageHeaderProps {
  onClose?: () => void;
  onSupport: () => void;
  sampleCsvHref: string;
  sampleCsvDownload: string;
  importedTransactionsCount: number;
  onRequestCleanup: () => void;
}

const iconBtnClass = cn(
  RESPONSIVE.TOUCH_TARGET_CLASS,
  ICON_SYSTEM.INTERACTIVE_BTN_CLASS,
  SHELL_LAYOUT.MOBILE_TOOLBAR_ICON_BTN_CLASS,
);

export function ImportMobilePageHeader({
  onClose,
  onSupport,
  sampleCsvHref,
  sampleCsvDownload,
  importedTransactionsCount,
  onRequestCleanup,
}: ImportMobilePageHeaderProps) {
  const trailing = (
    <Stack direction="row" spacing={1} alignItems="center" className="shrink-0 flex-nowrap">
      <button
        type="button"
        className={iconBtnClass}
        aria-label={UI_TEXT.IMPORT_SUPPORT}
        onClick={onSupport}
      >
        <HelpOutlineIcon className={ICON_SYSTEM.SIZE_CLASS.sm} aria-hidden />
      </button>
      <a
        href={sampleCsvHref}
        download={sampleCsvDownload}
        className={iconBtnClass}
        aria-label={UI_TEXT.IMPORT_SAMPLE_CSV_ARIA}
      >
        <DownloadIcon className={ICON_SYSTEM.SIZE_CLASS.sm} aria-hidden />
      </a>
      {importedTransactionsCount > 0 ? (
        <button
          type="button"
          className={cn(iconBtnClass, "text-expense hover:bg-expense/10 hover:text-expense")}
          aria-label={UI_TEXT.CLEANUP_IMPORTED_DATA}
          onClick={onRequestCleanup}
        >
          <DeleteIcon className={ICON_SYSTEM.SIZE_CLASS.sm} aria-hidden />
        </button>
      ) : null}
      {onClose ? (
        <button
          type="button"
          className={iconBtnClass}
          aria-label={UI_TEXT.HIDE_IMPORT}
          onClick={onClose}
        >
          <CloseIcon className={ICON_SYSTEM.SIZE_CLASS.sm} aria-hidden />
        </button>
      ) : null}
    </Stack>
  );

  return (
    <PageHeader
      title={UI_TEXT.IMPORT_TRANSACTIONS}
      subtitle={UI_TEXT.IMPORT_TRANSACTIONS_SUBTITLE_MOBILE}
      showMobileMenu
      trailing={trailing}
    />
  );
}
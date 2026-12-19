"use client";

import {
  GMAIL_UI_TEXT,
  IMPORT_CHIP_WRAP_CLASS,
  IMPORT_FILE_CHIP_ACTIVE_CLASS,
  IMPORT_FILE_CHIP_CLASS,
  IMPORT_FILE_CHIP_SEPARATOR,
  UI_TEXT,
} from "@constants";

import type { GmailLockedAttachment } from "@/types/gmail";

import { Chip, Text } from "@ui";

import { importCardIdentityBankChipClass } from "@utils/importBankChip";

import { ImportFileName } from "./ImportFileName";

export function ImportFileNameChip({
  name,
  bankLabel,
  active = false,
}: {
  name: string;
  bankLabel?: string | null;
  active?: boolean;
}) {
  const title = bankLabel?.trim()
    ? `${bankLabel.trim()}${IMPORT_FILE_CHIP_SEPARATOR}${name}`
    : name;
  return (
    <span
      className={`${IMPORT_FILE_CHIP_CLASS} ${importCardIdentityBankChipClass(bankLabel)} ${
        active ? IMPORT_FILE_CHIP_ACTIVE_CLASS : ""
      }`}
      title={title}
    >
      <ImportFileName name={name} bankLabel={bankLabel} />
    </span>
  );
}

/** Waiting queue label with tabular count (mobile header / desktop actions). */
export function ImportLockedWaitingCount({ count }: { count: number }) {
  return (
    <Text
      variant="caption"
      component="span"
      className="shrink-0 whitespace-nowrap !text-[11px] !font-medium !text-warning"
    >
      <Text variant="amount" component="span" className="!text-[11px] !font-semibold !text-warning">
        {count}
      </Text>
      {` ${UI_TEXT.IMPORT_LOCKED_STATEMENTS_WAITING_SUFFIX}`}
    </Text>
  );
}

export type ImportPdfLockedSourceMetaProps = {
  pdfLocked: boolean;
  fileName?: string | null;
  gmailItem?: GmailLockedAttachment | null;
  /** Tighter single/two-row layout for ~390px card headers. */
  compact?: boolean;
};

export function ImportPdfLockedSourceMeta({
  pdfLocked,
  fileName,
  gmailItem,
  compact = false,
}: ImportPdfLockedSourceMetaProps) {
  if (pdfLocked && fileName) {
    return (
      <span className={compact ? "min-w-0 w-full" : "max-w-70"} title={fileName}>
        <ImportFileNameChip name={fileName} active />
      </span>
    );
  }

  if (!pdfLocked && gmailItem) {
    const bankLabel = gmailItem.bankLabel || GMAIL_UI_TEXT.IMPORT_GMAIL_BANK_LABEL_FALLBACK;
    const chips = (
      <div className={IMPORT_CHIP_WRAP_CLASS}>
        <Chip as="span" size="sm" tone="warning">
          {GMAIL_UI_TEXT.IMPORT_GMAIL_FROM_LABEL}
        </Chip>
        <ImportFileNameChip name={gmailItem.filename} bankLabel={bankLabel} active />
      </div>
    );

    return chips;
  }

  return null;
}

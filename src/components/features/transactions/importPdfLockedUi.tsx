"use client";

import { GMAIL_UI_TEXT, UI_TEXT } from "@constants";

import type { GmailLockedAttachment } from "@/types/gmail";

import { Chip, Stack, Text } from "@ui";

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
        <Text variant="caption" truncate className={compact ? undefined : "sm:!text-sm"}>
          {fileName}
        </Text>
      </span>
    );
  }

  if (!pdfLocked && gmailItem) {
    if (compact) {
      return (
        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          flexWrap="wrap"
          className="min-w-0 w-full gap-y-1"
        >
          <Chip as="span" size="sm" tone="warning" className="shrink-0">
            {GMAIL_UI_TEXT.IMPORT_GMAIL_FROM_LABEL}
          </Chip>
          <Chip as="span" size="sm" tone="brand" className="shrink-0">
            {gmailItem.bankLabel || GMAIL_UI_TEXT.IMPORT_GMAIL_BANK_LABEL_FALLBACK}
          </Chip>
          <span className="min-w-0 flex-1 basis-full sm:basis-auto" title={gmailItem.filename}>
            <Text variant="caption" truncate>
              {gmailItem.filename}
            </Text>
          </span>
        </Stack>
      );
    }

    return (
      <>
        <Stack direction="row" spacing={0.75} flexWrap="wrap" justifyContent={{ sm: "flex-end" }}>
          <Chip as="span" size="sm" tone="warning">
            {GMAIL_UI_TEXT.IMPORT_GMAIL_FROM_LABEL}
          </Chip>
          <Chip as="span" size="sm" tone="brand">
            {gmailItem.bankLabel || GMAIL_UI_TEXT.IMPORT_GMAIL_BANK_LABEL_FALLBACK}
          </Chip>
        </Stack>
        <span className="max-w-70" title={gmailItem.filename}>
          <Text variant="caption" truncate className="sm:!text-sm">
            {gmailItem.filename}
          </Text>
        </span>
      </>
    );
  }

  return null;
}
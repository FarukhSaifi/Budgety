"use client";

import { IMPORT_FILE_CHIP_SEPARATOR } from "@constants";

import { cn } from "@utils/cn";
import { splitImportFileName } from "@utils/importFileName";

export function ImportFileName({
  name,
  bankLabel,
  className,
}: {
  name: string;
  bankLabel?: string | null;
  className?: string;
}) {
  const { stem, extension } = splitImportFileName(name);
  const bank = bankLabel?.trim();
  const title = bank ? `${bank}${IMPORT_FILE_CHIP_SEPARATOR}${name}` : name;
  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-baseline", className)} title={title}>
      {bank ? (
        <span className="shrink-0">
          {bank}
          {IMPORT_FILE_CHIP_SEPARATOR}
        </span>
      ) : null}
      <span className="truncate">{stem}</span>
      {extension ? <span className="shrink-0">{extension}</span> : null}
    </span>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { SortingState } from "@tanstack/react-table";
import {
  getCoreRowModel,
  getSortedRowModel,
  legacyCreateColumnHelper,
  useLegacyTable,
} from "@tanstack/react-table/legacy";

import {
  DATA_TABLE,
  DATA_TABLE_DENSITY,
  DESIGN_SYSTEM_UI,
  IMPORT_PREVIEW_SORT_KEYS,
  TRANSACTION_TYPES,
  UI_TEXT,
} from "@constants";

import { DataTable } from "@ui";



import type { DuplicateKeyMap } from "@hooks/useDuplicateKeys";
import { stagingRowNeedsReview, type StagingRow } from "@utils/importHelpers";

import ImportPreviewRow from "./ImportPreviewRow";
import type { StagingRowPatch } from "./ImportPreviewRow.types";

const columnHelper = legacyCreateColumnHelper<StagingRow>();

function signedAmount(row: StagingRow): number {
  const abs = Math.abs(Number(row.amount) || 0);
  return row.type === TRANSACTION_TYPES.INCOME ? abs : -abs;
}

function SelectAllCheckbox({
  checked,
  indeterminate,
  disabled,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={inputRef}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={DESIGN_SYSTEM_UI.SELECT_ALL_ROWS}
      className="h-4 w-4 rounded border-outline-variant text-primary-main focus:ring-primary-main/40 disabled:opacity-50"
    />
  );
}

export interface ImportPreviewTableProps {
  rows: StagingRow[];
  duplicateKeys: DuplicateKeyMap;
  onToggle: (key: string, selected: boolean) => void;
  onRowChange: (key: string, patch: StagingRowPatch) => void;
  onToggleAll?: (selected: boolean) => void;
  emptyMessage?: string;
}

/**
 * Import / Review staging table — TanStack for sort; ImportPreviewRow keeps editors.
 */
export function ImportPreviewTable({
  rows,
  duplicateKeys,
  onToggle,
  onRowChange,
  onToggleAll,
  emptyMessage = DESIGN_SYSTEM_UI.EMPTY_TABLE,
}: ImportPreviewTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: IMPORT_PREVIEW_SORT_KEYS.DATE, desc: true },
  ]);

  const selectableCount = useMemo(
    () => rows.filter((r) => !duplicateKeys.has(r.key)).length,
    [rows, duplicateKeys],
  );
  const selectedSelectableCount = useMemo(
    () => rows.filter((r) => r.selected && !duplicateKeys.has(r.key)).length,
    [rows, duplicateKeys],
  );
  const allSelected = selectableCount > 0 && selectedSelectableCount === selectableCount;
  const isIndeterminate = selectedSelectableCount > 0 && selectedSelectableCount < selectableCount;

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "select",
          header: () =>
            onToggleAll ? (
              <SelectAllCheckbox
                checked={allSelected}
                indeterminate={isIndeterminate}
                disabled={selectableCount === 0}
                onChange={onToggleAll}
              />
            ) : (
              "✓"
            ),
          size: 48,
          enableSorting: false,
          meta: { align: "center" },
        }),
        columnHelper.accessor("date", {
          id: IMPORT_PREVIEW_SORT_KEYS.DATE,
          header: UI_TEXT.DATE,
          size: 120,
        }),
        columnHelper.accessor("title", {
          id: IMPORT_PREVIEW_SORT_KEYS.DESCRIPTION,
          header: UI_TEXT.DESCRIPTION,
        }),
        columnHelper.accessor("category", {
          id: IMPORT_PREVIEW_SORT_KEYS.CATEGORY,
          header: UI_TEXT.CATEGORY_PLACEHOLDER,
          size: 210,
        }),
        columnHelper.accessor((row) => signedAmount(row), {
          id: IMPORT_PREVIEW_SORT_KEYS.AMOUNT,
          header: UI_TEXT.AMOUNT,
          size: 130,
          sortFn: "basic",
          meta: { align: "right" },
        }),
        columnHelper.accessor((row) => (stagingRowNeedsReview(row, duplicateKeys.has(row.key)) ? 1 : 0), {
          id: IMPORT_PREVIEW_SORT_KEYS.STATUS,
          header: UI_TEXT.STATUS,
          size: 150,
          sortFn: "basic",
        }),
      ]),
    [allSelected, duplicateKeys, isIndeterminate, onToggleAll, selectableCount],
  );

  const table = useLegacyTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: (row) => row.key,
  });

  const useScrollCap = rows.length > 12;
  const virtualHint = rows.length >= DATA_TABLE.VIRTUALIZE_AFTER_ROWS;

  return (
    <DataTable
      table={table}
      density={DATA_TABLE_DENSITY.COMPACT}
      bare
      stickyHeader
      maxHeightClassName={useScrollCap || virtualHint ? "max-h-[54vh]" : undefined}
      emptyMessage={emptyMessage}
      renderRow={(tableRow) => {
        const row = tableRow.original;
        return (
          <ImportPreviewRow
            key={row.key}
            row={row}
            isDuplicate={duplicateKeys.has(row.key)}
            duplicateReason={duplicateKeys.get(row.key)}
            onToggle={onToggle}
            onRowChange={onRowChange}
            variant="table"
          />
        );
      }}
    />
  );
}

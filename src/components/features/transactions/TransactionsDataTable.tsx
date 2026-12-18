"use client";

import { useMemo, useRef, useState } from "react";

import type { SortingState } from "@tanstack/react-table";
import { flexRender } from "@tanstack/react-table";
import {
  getCoreRowModel,
  getSortedRowModel,
  useLegacyTable,
} from "@tanstack/react-table/legacy";
import { useVirtualizer } from "@tanstack/react-virtual";

import { DATA_TABLE, DATA_TABLE_DENSITY, RESPONSIVE, UI_TEXT } from "@constants";

import { DataTable, resolveColumnAlign } from "@components/ui/DataTable";

import { useCurrencyFormatter } from "@hooks/useCurrencyFormatter";
import { cn } from "@utils/cn";

import type { Transaction } from "@/types";

import { useTransactionColumns } from "./transactionColumns";

export interface TransactionsDataTableProps {
  /** Filtered transaction rows (from Redux selectors / screen filters). */
  rows: Transaction[];
  loading?: boolean;
  compact?: boolean;
  bare?: boolean;
  className?: string;
  maxHeightClassName?: string;
  onRowClick?: (transaction: Transaction) => void;
  emptyMessage?: string;
}

/**
 * TanStack Table surface for transactions — data from Redux/selectors via props.
 * Sort state stays local (ephemeral UI); domain data stays in Redux.
 * Virtualizes when row count exceeds DATA_TABLE.VIRTUALIZE_AFTER_ROWS.
 */
export function TransactionsDataTable({
  rows,
  loading = false,
  compact = false,
  bare = false,
  className,
  maxHeightClassName = "max-h-[70vh]",
  onRowClick,
  emptyMessage = UI_TEXT.NO_TRANSACTIONS,
}: TransactionsDataTableProps) {
  const { formatCurrency } = useCurrencyFormatter();
  const columns = useTransactionColumns(formatCurrency, { compact });
  const [sorting, setSorting] = useState<SortingState>([{ id: "date", desc: true }]);
  const parentRef = useRef<HTMLDivElement>(null);

  const tableData = useMemo(() => rows, [rows]);

  const table = useLegacyTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: (row) => row.id,
  });

  const sortedRows = table.getRowModel().rows;
  const shouldVirtualize = !loading && sortedRows.length > DATA_TABLE.VIRTUALIZE_AFTER_ROWS;
  const density = compact ? DATA_TABLE_DENSITY.COMPACT : DATA_TABLE_DENSITY.COMFORTABLE;
  const pad = density === DATA_TABLE_DENSITY.COMPACT ? "px-3 py-2" : "px-4 py-3";

  // TanStack Virtual returns unstable function refs; safe here — rows drive render, not memoized children.
  // eslint-disable-next-line react-hooks/incompatible-library -- intentional virtualization for large lists
  const virtualizer = useVirtualizer({
    count: shouldVirtualize ? sortedRows.length : 0,
    getScrollElement: () => parentRef.current,
    estimateSize: () =>
      density === DATA_TABLE_DENSITY.COMPACT
        ? DATA_TABLE.ROW_HEIGHT_COMPACT
        : DATA_TABLE.ROW_HEIGHT_COMFORTABLE,
    overscan: 12,
  });

  if (!shouldVirtualize) {
    return (
      <DataTable
        table={table}
        density={density}
        loading={loading}
        emptyMessage={emptyMessage}
        bare={bare}
        className={className}
        maxHeightClassName={maxHeightClassName}
        onRowClick={onRowClick ? (row) => onRowClick(row.original) : undefined}
      />
    );
  }

  const virtualItems = virtualizer.getVirtualItems();
  const paddingTop = virtualItems.length > 0 ? virtualItems[0]!.start : 0;
  const paddingBottom =
    virtualItems.length > 0
      ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1]!.end
      : 0;
  const colCount = Math.max(table.getAllLeafColumns().length, 1);

  return (
    <div
      className={cn(
        !bare && "overflow-hidden rounded-lg border border-outline-variant/60 bg-card shadow-card",
        bare && "overflow-hidden",
        className,
      )}
    >
      <div ref={parentRef} className={cn("overflow-auto", maxHeightClassName)}>
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-surface-low/90 text-label text-on-surface-variant backdrop-blur">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-outline-variant/60">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const align = resolveColumnAlign(header.column.columnDef.meta);
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      colSpan={header.colSpan}
                      className={cn(
                        pad,
                        "whitespace-nowrap font-semibold tracking-wide",
                        align === "right" && "text-right",
                        align === "center" && "text-center",
                      )}
                      style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                      aria-sort={
                        sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : canSort ? "none" : undefined
                      }
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          className={cn(
                            "inline-flex items-center gap-1 rounded-sm text-inherit hover:text-brand-deep",
                            RESPONSIVE.TOUCH_TARGET_CLASS,
                            "md:min-h-0 md:min-w-0",
                            align === "right" && "ml-auto justify-end",
                            align === "center" && "mx-auto justify-center",
                          )}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span className="text-[10px] text-outline" aria-hidden>
                            {sorted === "asc" ? "↑" : sorted === "desc" ? "↓" : ""}
                          </span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-outline-variant/40">
            {paddingTop > 0 ? (
              <tr aria-hidden>
                <td colSpan={colCount} style={{ height: paddingTop }} />
              </tr>
            ) : null}
            {virtualItems.map((virtualRow) => {
              const row = sortedRows[virtualRow.index];
              if (!row) return null;
              return (
                <tr
                  key={row.id}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn(
                    "bg-card transition-colors duration-fast ease-standard hover:bg-surface-low/80",
                    onRowClick &&
                      "cursor-pointer focus-visible:bg-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-main/50",
                  )}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick(row.original);
                          }
                        }
                      : undefined
                  }
                >
                  {row.getVisibleCells().map((cell) => {
                    const align = resolveColumnAlign(cell.column.columnDef.meta);
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          pad,
                          "text-sm text-brand-deep",
                          align === "right" && "text-right",
                          align === "center" && "text-center",
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {paddingBottom > 0 ? (
              <tr aria-hidden>
                <td colSpan={colCount} style={{ height: paddingBottom }} />
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

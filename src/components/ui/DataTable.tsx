"use client";

import type { KeyboardEvent, ReactNode } from "react";

import { flexRender, type RowData } from "@tanstack/react-table";
import type { LegacyReactTable, LegacyRow } from "@tanstack/react-table/legacy";

import { DATA_TABLE, DATA_TABLE_DENSITY, DESIGN_SYSTEM_UI, ICON_SYSTEM, RESPONSIVE } from "@constants";

import { Spinner } from "@common";

import { cn } from "@utils/cn";

export type DataTableDensity = (typeof DATA_TABLE_DENSITY)[keyof typeof DATA_TABLE_DENSITY];
export type DataTableColumnAlign = "left" | "center" | "right";

export function resolveColumnAlign(meta: unknown): DataTableColumnAlign {
  if (meta && typeof meta === "object" && "align" in meta) {
    const align = (meta as { align?: unknown }).align;
    if (align === "right" || align === "center") return align;
  }
  return "left";
}

function isInteractiveDescendant(event: KeyboardEvent<HTMLTableRowElement>): boolean {
  const target = event.target as HTMLElement | null;
  if (!target || target === event.currentTarget) return false;
  return Boolean(target.closest("button, a, input, select, textarea, [role='button']"));
}

export interface DataTableProps<TData extends RowData> {
  table: LegacyReactTable<TData>;
  density?: DataTableDensity;
  loading?: boolean;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  className?: string;
  /** Sticky header for scrollable panels. */
  stickyHeader?: boolean;
  /** Optional row click (desktop ledger / recent activity). */
  onRowClick?: (row: LegacyRow<TData>) => void;
  /** When true, omit outer card chrome (embed in existing panel). */
  bare?: boolean;
  /** Override tbody max-height for virtualized / scroll regions. */
  maxHeightClassName?: string;
  /**
   * Feature-owned full row markup (e.g. ImportPreviewRow `<tr>`).
   * When set, DataTable still renders headers; body uses this renderer.
   */
  renderRow?: (row: LegacyRow<TData>) => ReactNode;
}

const CELL_PAD: Record<DataTableDensity, string> = {
  [DATA_TABLE_DENSITY.COMPACT]: "px-3 py-2",
  [DATA_TABLE_DENSITY.COMFORTABLE]: "px-4 py-3",
};

export function DataTable<TData extends RowData>({
  table,
  density = DATA_TABLE_DENSITY.COMFORTABLE,
  loading = false,
  emptyMessage = DESIGN_SYSTEM_UI.EMPTY_TABLE,
  emptyIcon,
  className,
  stickyHeader = true,
  onRowClick,
  bare = false,
  maxHeightClassName,
  renderRow,
}: DataTableProps<TData>) {
  const rows = table.getRowModel().rows;
  const pad = CELL_PAD[density];
  const colCount = Math.max(table.getAllLeafColumns().length, 1);

  return (
    <div
      className={cn(
        !bare && "overflow-hidden rounded-lg border border-outline-variant/60 bg-card shadow-card",
        bare && "overflow-hidden",
        className,
      )}
    >
      <div className={cn("overflow-auto", maxHeightClassName)}>
        <table className="w-full border-collapse text-left">
          <thead
            className={cn(
              "bg-surface-low/90 text-label text-on-surface-variant backdrop-blur",
              stickyHeader && "sticky top-0 z-10",
            )}
          >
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
            {loading ? (
              <tr>
                <td colSpan={colCount} className="px-4 py-12 text-center">
                  <Spinner label={DESIGN_SYSTEM_UI.LOADING_ROWS} />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="px-4 py-12 text-center">
                  {emptyIcon}
                  <p className="text-sm text-on-surface-variant">{emptyMessage}</p>
                </td>
              </tr>
            ) : renderRow ? (
              rows.map((row) => renderRow(row))
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn(
                    "bg-card",
                    ICON_SYSTEM.ROW_CLASS,
                    "hover:bg-surface-low/80",
                    row.getIsSelected() && "bg-primary-soft/40",
                    onRowClick &&
                      "cursor-pointer focus-visible:bg-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-main/50",
                  )}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (isInteractiveDescendant(e)) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  data-state={row.getIsSelected() ? "selected" : undefined}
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
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export { DATA_TABLE };

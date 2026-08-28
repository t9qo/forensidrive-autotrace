"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { AlertTriangle, ArrowDown, ArrowUp, ChevronsUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "./empty-state";
import { formatNumber } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import type { SortOrder } from "@/domain";

/**
 * Column meta:
 * - `sortKey`   opts the header into server-side sorting
 * - `width`     a CSS width for `<col>` (any column with a width switches the
 *               table to `table-layout: fixed` so columns never push siblings)
 * - `cellClassName` / `headClassName` extra classes on the `<td>` / `<th>`
 */
export type DataColumn<T> = ColumnDef<T> & {
  sortKey?: string;
  width?: string;
  cellClassName?: string;
  headClassName?: string;
};

interface DataTableProps<T> {
  columns: DataColumn<T>[];
  data: T[] | undefined;
  isLoading?: boolean;
  getRowId?: (row: T) => string;
  onRowClick?: (row: T) => void;
  sort?: string;
  order?: SortOrder;
  onSort?: (key: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  error?: Error | null;
  onRetry?: () => void;
  /** Total rows (server) for the count line. */
  total?: number;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  isLoading,
  getRowId,
  onRowClick,
  sort,
  order,
  onSort,
  emptyTitle,
  emptyDescription,
  error,
  onRetry,
  className,
}: DataTableProps<T>) {
  const { t } = useI18n();
  const table = useReactTable({
    data: data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId,
    manualSorting: true,
    manualPagination: true,
  });

  const hasWidths = columns.some((c) => c.width);

  if (isLoading && !data) {
    return (
      <div className={cn("flex flex-col gap-2 rounded-card border border-border p-3", className)}>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }

  if (error && !data) {
    return (
      <EmptyState
        className={className}
        icon={AlertTriangle}
        title={t("state.error")}
        description={error.message}
        action={
          onRetry ? (
            <Button size="sm" variant="outline" onClick={onRetry}>
              {t("action.retry")}
            </Button>
          ) : undefined
        }
      />
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        className={className}
        title={emptyTitle ?? t("table.noResults")}
        description={emptyDescription}
        compact
      />
    );
  }

  return (
    <div className={cn("rounded-card border border-border", className)}>
      <Table className={cn(hasWidths && "table-fixed")}>
        {hasWidths && (
          <colgroup>
            {columns.map((c, i) => (
              <col key={c.id ?? i} style={c.width ? { width: c.width } : undefined} />
            ))}
          </colgroup>
        )}
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="hover:bg-transparent">
              {hg.headers.map((header) => {
                const meta = header.column.columnDef as DataColumn<T>;
                const sortable = Boolean(meta.sortKey && onSort);
                const active = sort === meta.sortKey;
                return (
                  <TableHead key={header.id} className={meta.headClassName}>
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => onSort!(meta.sortKey!)}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {active ? (
                          order === "asc" ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <ChevronsUpDown className="size-3 opacity-40" />
                        )}
                      </button>
                    ) : header.isPlaceholder ? null : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              className={cn(onRowClick && "cursor-pointer")}
            >
              {row.getVisibleCells().map((cell) => {
                const meta = cell.column.columnDef as DataColumn<T>;
                return (
                  <TableCell key={cell.id} className={cn("min-w-0", meta.cellClassName)}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

export function TablePagination({
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const { t, locale } = useI18n();
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs text-muted-foreground">
      <span className="tabular-nums">
        {formatNumber(from, locale)}–{formatNumber(to, locale)} {t("table.of")}{" "}
        {formatNumber(total, locale)}
      </span>
      <div className="flex items-center gap-3">
        {onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span>{t("table.rowsPerPage")}</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => onPageSizeChange(Number(v))}
              options={[10, 25, 50, 100].map((n) => ({ value: String(n), label: String(n) }))}
              className="w-[4.5rem]"
            />
          </div>
        )}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="السابق"
          >
            <ChevronRight className="size-4 rtl:hidden" />
            <ChevronLeft className="hidden size-4 rtl:block" />
          </Button>
          <span className="px-1 tabular-nums">
            {formatNumber(page, locale)} / {formatNumber(Math.max(1, totalPages), locale)}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="التالي"
          >
            <ChevronLeft className="size-4 rtl:hidden" />
            <ChevronRight className="hidden size-4 rtl:block" />
          </Button>
        </div>
      </div>
    </div>
  );
}

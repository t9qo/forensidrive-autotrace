"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ListParams, SortOrder } from "@/domain";

/**
 * Table state lives in the URL query string, so list views are shareable,
 * back-button friendly and "saved-query ready" (a saved query is just a stored
 * querystring). One hook drives every list screen.
 *
 *   ?page=2&pageSize=25&q=camry&sort=incidentDate&order=desc&f_status=under_review
 *
 * Facet filters use the `f_` prefix and may repeat (`?f_severity=high&f_severity=critical`).
 */
export interface TableQuery {
  params: ListParams;
  page: number;
  pageSize: number;
  q: string;
  sort?: string;
  order: SortOrder;
  filters: Record<string, string[]>;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setSearch: (q: string) => void;
  setSort: (column: string) => void;
  toggleFilter: (key: string, value: string) => void;
  setFilter: (key: string, values: string[]) => void;
  clearFilters: () => void;
  hasActiveFilters: boolean;
}

export function useTableQuery(defaults?: { pageSize?: number; sort?: string; order?: SortOrder }): TableQuery {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const page = Math.max(1, Number(sp.get("page")) || 1);
  const pageSize = Number(sp.get("pageSize")) || defaults?.pageSize || 25;
  const q = sp.get("q") ?? "";
  const sort = sp.get("sort") ?? defaults?.sort;
  const order = (sp.get("order") as SortOrder) || defaults?.order || "desc";

  const filters = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const [key, value] of sp.entries()) {
      if (key.startsWith("f_")) (out[key.slice(2)] ??= []).push(value);
    }
    return out;
  }, [sp]);

  const commit = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(sp.toString());
      mutate(next);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [router, pathname, sp],
  );

  const setPage = useCallback((p: number) => commit((n) => n.set("page", String(p))), [commit]);
  const setPageSize = useCallback(
    (s: number) =>
      commit((n) => {
        n.set("pageSize", String(s));
        n.set("page", "1");
      }),
    [commit],
  );
  const setSearch = useCallback(
    (value: string) =>
      commit((n) => {
        if (value) n.set("q", value);
        else n.delete("q");
        n.set("page", "1");
      }),
    [commit],
  );
  const setSort = useCallback(
    (column: string) =>
      commit((n) => {
        const curSort = n.get("sort");
        const curOrder = n.get("order") ?? "desc";
        if (curSort === column) {
          n.set("order", curOrder === "desc" ? "asc" : "desc");
        } else {
          n.set("sort", column);
          n.set("order", "desc");
        }
      }),
    [commit],
  );
  const toggleFilter = useCallback(
    (key: string, value: string) =>
      commit((n) => {
        const current = n.getAll(`f_${key}`);
        n.delete(`f_${key}`);
        const nextValues = current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value];
        for (const v of nextValues) n.append(`f_${key}`, v);
        n.set("page", "1");
      }),
    [commit],
  );
  const setFilter = useCallback(
    (key: string, values: string[]) =>
      commit((n) => {
        n.delete(`f_${key}`);
        for (const v of values) n.append(`f_${key}`, v);
        n.set("page", "1");
      }),
    [commit],
  );
  const clearFilters = useCallback(
    () =>
      commit((n) => {
        for (const key of [...n.keys()]) if (key.startsWith("f_")) n.delete(key);
        n.delete("q");
        n.set("page", "1");
      }),
    [commit],
  );

  const params: ListParams = {
    page,
    pageSize,
    q: q || undefined,
    sort,
    order,
    filters: Object.keys(filters).length ? filters : undefined,
  };

  return {
    params,
    page,
    pageSize,
    q,
    sort,
    order,
    filters,
    setPage,
    setPageSize,
    setSearch,
    setSort,
    toggleFilter,
    setFilter,
    clearFilters,
    hasActiveFilters: Boolean(q) || Object.keys(filters).length > 0,
  };
}

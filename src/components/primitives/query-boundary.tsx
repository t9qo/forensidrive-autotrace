"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "./empty-state";
import { useI18n } from "@/lib/i18n/provider";

interface QueryBoundaryProps<T> {
  query: UseQueryResult<T>;
  children: (data: T) => React.ReactNode;
  /** Predicate for "empty" — defaults to empty array / nullish. */
  isEmpty?: (data: T) => boolean;
  loading?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

/**
 * Standard loading / error / empty handling for a TanStack Query result so
 * every screen renders these states identically.
 */
export function QueryBoundary<T>({
  query,
  children,
  isEmpty,
  loading,
  emptyTitle,
  emptyDescription,
  className,
}: QueryBoundaryProps<T>) {
  const { t } = useI18n();

  if (query.isPending) {
    return (
      <div className={className}>
        {loading ?? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}
      </div>
    );
  }

  if (query.isError) {
    return (
      <EmptyState
        className={className}
        icon={AlertTriangle}
        title={t("state.error")}
        description={
          query.error instanceof Error ? query.error.message : t("state.emptyHint")
        }
        action={
          <Button size="sm" variant="outline" onClick={() => query.refetch()}>
            {t("action.retry")}
          </Button>
        }
      />
    );
  }

  const data = query.data as T;
  const empty = isEmpty
    ? isEmpty(data)
    : Array.isArray(data)
      ? data.length === 0
      : data == null;

  if (empty) {
    return (
      <EmptyState
        className={className}
        title={emptyTitle ?? t("state.empty")}
        description={emptyDescription ?? t("state.emptyHint")}
        compact
      />
    );
  }

  return <div className={className}>{children(data)}</div>;
}

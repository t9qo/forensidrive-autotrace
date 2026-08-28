"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

interface DataToolbarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Filter controls (selects, severity toggles). */
  children?: React.ReactNode;
  /** Right-aligned actions (export, column visibility). */
  actions?: React.ReactNode;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  resultCount?: number;
  className?: string;
}

/**
 * Shared table/list header: search on the inline-start, filters in the middle,
 * actions on the inline-end. Wraps gracefully on narrow viewports.
 */
export function DataToolbar({
  search,
  onSearchChange,
  searchPlaceholder,
  children,
  actions,
  hasActiveFilters,
  onClearFilters,
  resultCount,
  className,
}: DataToolbarProps) {
  const { t, locale } = useI18n();

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {onSearchChange && (
          <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground" />
            <Input
              value={search ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder ?? t("action.search")}
              className="ps-8"
            />
          </div>
        )}
        {children}
        {hasActiveFilters && onClearFilters && (
          <Button variant="ghost" size="sm" onClick={onClearFilters}>
            <X className="size-3.5" />
            {t("action.clearFilters")}
          </Button>
        )}
        {actions && <div className="ms-auto flex items-center gap-2">{actions}</div>}
      </div>
      {typeof resultCount === "number" && (
        <p className="text-2xs text-muted-foreground">
          {new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US").format(
            resultCount,
          )}{" "}
          {t("table.results")}
        </p>
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import type { KpiMetric } from "@/domain";
import { cn } from "@/lib/utils";
import { formatCompactNumber, formatNumber, signed } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/provider";

interface StatCardProps {
  label: string;
  metric: KpiMetric;
  icon?: LucideIcon;
  /** Format the primary figure compactly (e.g. 1.3k). */
  compact?: boolean;
  onClick?: () => void;
}

/**
 * A single dashboard KPI. Deliberately quiet: neutral surface, one figure, one
 * trend line. Colour on the delta only, and only when the movement is
 * meaningful for that metric (`higherIsBetter`).
 */
export function StatCard({ label, metric, icon: Icon, compact, onClick }: StatCardProps) {
  const { locale } = useI18n();
  const { value, delta, deltaWindowDays, trend, higherIsBetter } = metric;

  const isGood =
    trend === "flat" ? null : (trend === "up") === higherIsBetter ? true : false;

  const TrendIcon = trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : Minus;

  return (
    <Card
      onClick={onClick}
      className={cn(
        "flex flex-col gap-3 p-4",
        onClick && "cursor-pointer transition-colors hover:border-border-strong hover:bg-muted/30",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        {Icon && (
          <span className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Icon className="size-4" />
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-2">
        <span className="text-3xl font-semibold tabular-nums tracking-tight">
          {compact ? formatCompactNumber(value, locale) : formatNumber(value, locale)}
        </span>
        <span
          className={cn(
            "mb-1 inline-flex items-center gap-0.5 text-xs font-medium tabular-nums",
            isGood === null && "text-muted-foreground",
            isGood === true && "text-success",
            isGood === false && "text-danger",
          )}
        >
          <TrendIcon className="size-3.5 rtl:-scale-x-100" />
          {signed(delta, locale)}
        </span>
      </div>

      <span className="text-2xs text-muted-foreground">
        مقارنةً بآخر {formatNumber(deltaWindowDays, locale)} يوم
      </span>
    </Card>
  );
}

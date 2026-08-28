"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RiskBand, Severity, TimeSeriesPoint } from "@/domain";
import { cn } from "@/lib/utils";
import { formatDate, formatNumber } from "@/lib/format";
import { RISK_BAND_META } from "@/lib/constants/risk";
import { SEVERITY_META } from "@/lib/constants/severity";
import { useI18n } from "@/lib/i18n/provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";

/**
 * Chart primitives. All colour comes from CSS custom properties so the charts
 * follow the theme (light/dark) and never introduce off-palette hues.
 * Recharts renders LTR internally; that is acceptable for axes of technical
 * time-series data.
 */

const TONE_VAR: Record<string, string> = {
  critical: "var(--color-critical)",
  danger: "var(--color-danger)",
  warning: "var(--color-warning)",
  success: "var(--color-success)",
  muted: "var(--color-muted-foreground)",
};

interface ChartTooltipPayloadEntry {
  name?: string;
  value?: number | string;
  color?: string;
  fill?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipPayloadEntry[];
  label?: string | number;
  labelFormatter?: (value: string | number) => string;
}

function ChartTooltip({ active, payload, label, labelFormatter }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      {label != null && (
        <div className="mb-1 font-medium text-foreground">
          {labelFormatter ? labelFormatter(label) : label}
        </div>
      )}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-1.5 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: p.color ?? p.fill }} />
          <span>{p.name}</span>
          <span className="technical-value ms-auto text-foreground">
            {typeof p.value === "number" ? p.value.toLocaleString("en-US") : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/* --- Interactive fraud-risk trend ---------------------------------- */

type RiskTimeRange = "90d" | "30d" | "7d";

export function FraudRiskAreaInteractive({
  data,
  flaggedForReview,
}: {
  data: TimeSeriesPoint[];
  flaggedForReview: number;
}) {
  const { locale } = useI18n();
  const [timeRange, setTimeRange] = React.useState<RiskTimeRange>("90d");

  const rows = React.useMemo(() => {
    const sorted = [...data].sort((a, b) => +new Date(a.t) - +new Date(b.t));
    const withAverage = sorted.map((point, index) => {
      const window = sorted.slice(Math.max(0, index - 2), index + 1);
      const average = window.reduce((sum, item) => sum + item.value, 0) / window.length;
      return { date: point.t, risk: point.value, average: Math.round(average * 10) / 10 };
    });

    const latest = withAverage.at(-1);
    if (!latest) return [];

    const rangeDays = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90;
    const startDate = new Date(latest.date);
    startDate.setDate(startDate.getDate() - rangeDays);
    return withAverage.filter((item) => new Date(item.date) >= startDate);
  }, [data, timeRange]);

  const copy = locale === "ar"
    ? {
        title: "اتجاه مخاطر الاحتيال",
        description: `${formatNumber(flaggedForReview, locale)} حالات بانتظار المراجعة`,
        risk: "درجة المخاطر",
        average: "المتوسط المتحرك",
        selectLabel: "اختر النطاق الزمني",
        ranges: [
          { value: "90d", label: "آخر 3 أشهر" },
          { value: "30d", label: "آخر 30 يومًا" },
          { value: "7d", label: "آخر 7 أيام" },
        ],
      }
    : {
        title: "Fraud risk trend",
        description: `${formatNumber(flaggedForReview, locale)} cases awaiting review`,
        risk: "Risk score",
        average: "Moving average",
        selectLabel: "Select time range",
        ranges: [
          { value: "90d", label: "Last 3 months" },
          { value: "30d", label: "Last 30 days" },
          { value: "7d", label: "Last 7 days" },
        ],
      };

  const formatChartDate = (value: string | number) =>
    formatDate(String(value), locale, { month: "short", day: "numeric" });

  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
        <div className="grid flex-1 gap-1">
          <CardTitle className="text-base">{copy.title}</CardTitle>
          <CardDescription>{copy.description}</CardDescription>
        </div>
        <Select
          aria-label={copy.selectLabel}
          className="w-full sm:w-40"
          value={timeRange}
          options={copy.ranges}
          onValueChange={(value) => setTimeRange(value as RiskTimeRange)}
        />
      </CardHeader>
      <CardContent className="px-2 pt-5 pb-4 sm:px-5">
        <div className="h-[260px] w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 4, left: 8 }}>
              <defs>
                <linearGradient id="fraudRiskFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.72} />
                  <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0.04} />
                </linearGradient>
                <linearGradient id="fraudAverageFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-chart-2)" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="var(--color-chart-2)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--color-border)" strokeOpacity={0.7} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                minTickGap={28}
                tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                tickFormatter={formatChartDate}
              />
              <RTooltip
                cursor={false}
                content={<ChartTooltip labelFormatter={formatChartDate} />}
              />
              <Area
                dataKey="average"
                name={copy.average}
                type="natural"
                fill="url(#fraudAverageFill)"
                stroke="var(--color-chart-2)"
                strokeWidth={1.5}
              />
              <Area
                dataKey="risk"
                name={copy.risk}
                type="natural"
                fill="url(#fraudRiskFill)"
                stroke="var(--color-chart-1)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-chart-1" aria-hidden />
            {copy.risk}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-chart-2" aria-hidden />
            {copy.average}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

/* --- Trend (mean risk over time) ------------------------------------- */

export function TrendAreaChart({
  data,
  height = 200,
  className,
}: {
  data: TimeSeriesPoint[];
  height?: number;
  className?: string;
}) {
  const { locale } = useI18n();
  const rows = data.map((d) => ({ ...d, label: formatDate(d.t, locale, { month: "short", day: "numeric" }) }));
  return (
    <div className={cn("w-full", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.25} />
              <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
            tickLine={false}
            axisLine={{ stroke: "var(--color-border)" }}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <RTooltip content={<ChartTooltip />} cursor={{ stroke: "var(--color-border)" }} />
          <Area
            type="monotone"
            dataKey="value"
            name="متوسط درجة المخاطر"
            stroke="var(--color-primary)"
            strokeWidth={2}
            fill="url(#trendFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* --- Risk band distribution (donut) -------------------------------- */

export function RiskBandDonut({
  data,
  className,
}: {
  data: { band: RiskBand; count: number }[];
  className?: string;
}) {
  const { locale } = useI18n();
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div className="relative h-[132px] w-[132px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <RTooltip content={<ChartTooltip />} />
            <Pie
              data={data}
              dataKey="count"
              nameKey="band"
              innerRadius={44}
              outerRadius={64}
              paddingAngle={2}
              strokeWidth={0}
            >
              {data.map((d) => (
                <Cell key={d.band} fill={TONE_VAR[RISK_BAND_META[d.band].tone]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-semibold tabular-nums">{formatNumber(total, locale)}</span>
          <span className="text-2xs text-muted-foreground">مطالبة نشطة</span>
        </div>
      </div>
      <ul className="flex flex-col gap-1.5 text-xs">
        {data.map((d) => (
          <li key={d.band} className="flex items-center gap-2">
            <span
              className="size-2 rounded-full"
              style={{ background: TONE_VAR[RISK_BAND_META[d.band].tone] }}
            />
            <span className="text-muted-foreground">
              {locale === "ar" ? RISK_BAND_META[d.band].labelAr : RISK_BAND_META[d.band].labelEn}
            </span>
            <span className="technical-value ms-auto font-medium text-foreground">{d.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --- Severity breakdown (dot · label · bar · count) -------------- */

/**
 * SOC severity summary. HTML rows (not a Recharts category axis, which clipped
 * the short Arabic severity labels): a coloured dot + fixed-width label + a
 * proportional bar + the count, so severity stays instantly scannable.
 */
export function SeverityBar({
  data,
  className,
}: {
  data: Partial<Record<Severity, number>>;
  className?: string;
}) {
  const { locale } = useI18n();
  const order: Severity[] = ["critical", "high", "medium", "low", "info"];
  const rows = order.map((s) => ({
    severity: s,
    label: SEVERITY_META[s].labelAr,
    tone: SEVERITY_META[s].tone,
    count: data[s] ?? 0,
  }));
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <ul className={cn("flex flex-col gap-2", className)}>
      {rows.map((r) => (
        <li key={r.severity} className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full"
            style={{ background: TONE_VAR[r.tone] }}
          />
          <span
            className={cn(
              "w-16 shrink-0 text-xs",
              r.count === 0 ? "text-muted-foreground/60" : "text-foreground",
            )}
          >
            {r.label}
          </span>
          <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full"
              style={{
                width: `${r.count === 0 ? 0 : Math.max(3, (r.count / max) * 100)}%`,
                background: TONE_VAR[r.tone],
              }}
            />
          </span>
          <span className="w-8 shrink-0 text-end text-xs font-semibold tabular-nums text-foreground">
            {formatNumber(r.count, locale)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/* --- Category distribution (label · bar · value) ----------------- */

/**
 * Plain HTML rows rather than a Recharts category axis: the Arabic label owns a
 * fixed-width column that may wrap to two lines, the bar is a separate flex item
 * (never starts under the text), and values are right-aligned in their own
 * column. No clipping, RTL-correct.
 */
export function CategoryBar({
  data,
  className,
}: {
  data: { label: string; count: number }[];
  className?: string;
}) {
  const { locale } = useI18n();
  const rows = [...data].sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <ul className={cn("flex flex-col gap-2.5", className)}>
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-3">
          <span className="line-clamp-2 w-[7.5rem] shrink-0 text-xs leading-snug text-muted-foreground">
            {r.label}
          </span>
          <span
            className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={`${r.label}: ${r.count}`}
          >
            <span
              className="block h-full rounded-full bg-chart-1"
              style={{ width: `${Math.max(2, (r.count / max) * 100)}%` }}
            />
          </span>
          <span className="w-9 shrink-0 text-end text-xs font-semibold tabular-nums text-foreground">
            {formatNumber(r.count, locale)}
          </span>
        </li>
      ))}
    </ul>
  );
}

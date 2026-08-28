"use client";

import * as React from "react";
import { ChevronDown, FlaskConical, Info } from "lucide-react";
import type { RiskBand, RiskScore as RiskScoreType } from "@/domain";
import { cn } from "@/lib/utils";
import { formatDateTime, formatNumber } from "@/lib/format";
import {
  RISK_BAND_META,
  RISK_BAND_RANGE,
  RISK_FACTOR_CATEGORY_META,
} from "@/lib/constants/risk";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useI18n } from "@/lib/i18n/provider";

const BAND_BAR: Record<RiskBand, string> = {
  low: "bg-success",
  medium: "bg-warning",
  high: "bg-danger",
  critical: "bg-critical",
};

const BAND_TEXT: Record<RiskBand, string> = {
  low: "text-success",
  medium: "text-warning-subtle-foreground",
  high: "text-danger",
  critical: "text-critical",
};

/* --- Compact: a value + band chip, for table cells ---------------------- */

export function RiskScoreCompact({
  value,
  band,
  className,
}: {
  value: number;
  band: RiskBand;
  className?: string;
}) {
  const { locale } = useI18n();
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className={cn("text-sm font-semibold tabular-nums", BAND_TEXT[band])}>
        {formatNumber(value, locale)}
      </span>
      <span
        className="h-1.5 w-14 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${value} / 100`}
      >
        <span
          className={cn("block h-full rounded-full", BAND_BAR[band])}
          style={{ width: `${value}%` }}
        />
      </span>
    </span>
  );
}

/* --- Meter: the segmented 0–100 scale with a marker -------------------- */

function RiskMeter({ value }: { value: number }) {
  const { locale } = useI18n();
  return (
    <div className="flex flex-col gap-1">
      <div className="relative h-2 w-full overflow-hidden rounded-full">
        <div className="absolute inset-0 flex">
          {(Object.keys(RISK_BAND_RANGE) as RiskBand[]).map((band) => {
            const [lo, hi] = RISK_BAND_RANGE[band];
            return (
              <span
                key={band}
                className={cn(BAND_BAR[band], "opacity-25")}
                style={{ width: `${hi - lo + 1}%` }}
              />
            );
          })}
        </div>
        <span
          className="absolute top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow-sm"
          style={{ insetInlineStart: `calc(${value}% - 6px)` }}
        />
      </div>
      <div className="flex justify-between text-2xs tabular-nums text-muted-foreground">
        <span>0</span>
        <span>{formatNumber(25, locale)}</span>
        <span>{formatNumber(50, locale)}</span>
        <span>{formatNumber(75, locale)}</span>
        <span>100</span>
      </div>
    </div>
  );
}

/* --- Full: explainable score with contributing factors ---------------- */

interface RiskScoreProps {
  score: RiskScoreType;
  className?: string;
  /** Hide the model/computed footnote (e.g. when shown elsewhere). */
  hideFootnote?: boolean;
}

export function RiskScore({ score, className, hideFootnote }: RiskScoreProps) {
  const { t, locale } = useI18n();
  const bandMeta = RISK_BAND_META[score.band];

  const sortedFactors = [...score.factors].sort((a, b) => b.weight - a.weight);
  const maxWeight = Math.max(1, ...sortedFactors.map((f) => Math.abs(f.weight)));

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-card border border-border bg-card p-4",
        score.simulated && "border-warning-border",
        className,
      )}
      data-simulation={score.simulated ? "" : undefined}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("risk.title")}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className={cn("text-3xl font-bold tabular-nums", BAND_TEXT[score.band])}>
              {formatNumber(score.value, locale)}
            </span>
            <span className="text-sm text-muted-foreground">/ 100</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {score.simulated && (
            <Badge variant="warning" className="gap-1">
              <FlaskConical className="size-3" />
              {t("sim.badge")}
            </Badge>
          )}
          <Badge
            variant={
              score.band === "critical"
                ? "critical"
                : score.band === "high"
                  ? "danger"
                  : score.band === "medium"
                    ? "warning"
                    : "success"
            }
          >
            {locale === "ar" ? bandMeta.labelAr : bandMeta.labelEn}
          </Badge>
        </div>
      </div>

      <RiskMeter value={score.value} />

      <div className="flex flex-col gap-1.5">
        <span className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">
          {t("risk.contributingFactors")}
        </span>

        {sortedFactors.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("risk.noFactors")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border/70">
            {sortedFactors.map((factor) => (
              <li key={factor.id}>
                <Collapsible>
                  <div className="flex items-center gap-3 py-2">
                    <span
                      className={cn(
                        "w-10 shrink-0 text-end text-sm font-semibold tabular-nums",
                        factor.weight >= 0 ? "text-danger" : "text-success",
                      )}
                    >
                      {factor.weight >= 0 ? "+" : "−"}
                      {formatNumber(Math.abs(factor.weight), locale)}
                    </span>

                    <span className="h-4 w-px bg-border" />

                    <span
                      className="hidden h-1.5 shrink-0 rounded-full bg-danger/70 sm:block"
                      style={{ width: `${(Math.abs(factor.weight) / maxWeight) * 64}px` }}
                    />

                    <span className="min-w-0 flex-1 text-sm leading-snug text-foreground">
                      {factor.label}
                    </span>

                    <Badge variant="muted" className="hidden shrink-0 md:inline-flex">
                      {locale === "ar"
                        ? RISK_FACTOR_CATEGORY_META[factor.category].labelAr
                        : RISK_FACTOR_CATEGORY_META[factor.category].labelEn}
                    </Badge>

                    {(factor.detail || factor.references.length > 0) && (
                      <CollapsibleTrigger className="shrink-0 rounded-xs p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=open]:rotate-180">
                        <ChevronDown className="size-3.5" />
                      </CollapsibleTrigger>
                    )}
                  </div>

                  <CollapsibleContent className="overflow-hidden">
                    <div className="flex flex-col gap-2 pb-3 ps-[3.25rem] pe-2 text-xs text-muted-foreground">
                      {factor.detail && <p>{factor.detail}</p>}
                      {factor.references.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {factor.references.map((ref) => (
                            <Badge key={`${ref.type}-${ref.id}`} variant="outline">
                              {ref.label ?? `${ref.type}:${ref.id}`}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!hideFootnote && (
        <div className="flex items-center gap-1.5 border-t border-border pt-3 text-2xs text-muted-foreground">
          <Info className="size-3" />
          <span>
            {t("risk.model")}{" "}
            <span className="technical-value">{score.modelVersion}</span>
            {" · "}
            {t("risk.computedAt")} {formatDateTime(score.computedAt, locale)}
          </span>
          {score.baseline > 0 && (
            <span className="ms-auto">
              {t("risk.baseline")}: {formatNumber(score.baseline, locale)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

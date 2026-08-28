import * as React from "react";
import type { Severity } from "@/domain";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SEVERITY_META } from "@/lib/constants/severity";
import { useI18n } from "@/lib/i18n/provider";

const TONE_TO_VARIANT = {
  critical: "critical",
  danger: "danger",
  warning: "warning",
  success: "success",
  muted: "muted",
} as const;

interface SeverityBadgeProps {
  severity: Severity;
  /** Show the underlying Wazuh rule level, e.g. "حرِج · 14". */
  ruleLevel?: number;
  size?: "sm" | "md";
  className?: string;
}

export function SeverityBadge({ severity, ruleLevel, className }: SeverityBadgeProps) {
  const { locale } = useI18n();
  const meta = SEVERITY_META[severity];
  return (
    <Badge
      variant={TONE_TO_VARIANT[meta.tone]}
      className={cn("gap-1 whitespace-nowrap", className)}
    >
      <SeverityDot severity={severity} />
      {locale === "ar" ? meta.labelAr : meta.labelEn}
      {typeof ruleLevel === "number" && (
        <span className="ms-0.5 tabular-nums opacity-60" aria-label={`مستوى ${ruleLevel}`}>
          {ruleLevel}
        </span>
      )}
    </Badge>
  );
}

/** Just the coloured dot — for dense table leading cells. */
export function SeverityDot({
  severity,
  className,
}: {
  severity: Severity;
  className?: string;
}) {
  const tone = SEVERITY_META[severity].tone;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        {
          "bg-critical": tone === "critical",
          "bg-danger": tone === "danger",
          "bg-warning": tone === "warning",
          "bg-success": tone === "success",
          "bg-muted-foreground/50": tone === "muted",
        },
        className,
      )}
    />
  );
}

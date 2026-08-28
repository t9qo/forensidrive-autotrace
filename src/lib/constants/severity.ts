import type { Severity } from "@/domain";

/**
 * Wazuh rule level (0–16) → ForensiDrive severity bucket.
 *
 * Authoritative source of the *live* mapping is the backend normalizer
 * (`src/server/integrations/wazuh-normalizer.ts` · `docs/wazuh-integration.md`),
 * which stamps `severity` onto every alert. The frontend trusts that field;
 * this helper is the fallback for scenario inputs and any alert lacking a
 * server-assigned severity. Keep it identical to `severityForWazuhLevel`.
 *
 *   0..3  INFO · 4..6 LOW · 7..9 MEDIUM · 10..12 HIGH · 13..16 CRITICAL
 */
export function severityFromRuleLevel(level: number): Severity {
  if (level >= 13) return "critical";
  if (level >= 10) return "high";
  if (level >= 7) return "medium";
  if (level >= 4) return "low";
  return "info";
}

export const SEVERITY_RULE_RANGE: Record<Severity, [number, number]> = {
  info: [0, 3],
  low: [4, 6],
  medium: [7, 9],
  high: [10, 12],
  critical: [13, 16],
};

export interface SeverityMeta {
  /** Ordering weight, high number = more severe. */
  rank: number;
  labelAr: string;
  labelEn: string;
  /** Semantic token family used for badges / row accents. */
  tone: "critical" | "danger" | "warning" | "success" | "muted";
}

export const SEVERITY_META: Record<Severity, SeverityMeta> = {
  critical: { rank: 4, labelAr: "حرِج", labelEn: "Critical", tone: "critical" },
  high: { rank: 3, labelAr: "مرتفع", labelEn: "High", tone: "danger" },
  medium: { rank: 2, labelAr: "متوسط", labelEn: "Medium", tone: "warning" },
  low: { rank: 1, labelAr: "منخفض", labelEn: "Low", tone: "success" },
  info: { rank: 0, labelAr: "معلوماتي", labelEn: "Info", tone: "muted" },
};

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];

export function compareSeverity(a: Severity, b: Severity): number {
  return SEVERITY_META[b].rank - SEVERITY_META[a].rank;
}

/** Normalize a backend SCREAMING severity (`CRITICAL`) to our lowercase enum. */
export function severityFromWire(value: string): Severity {
  const v = value.toLowerCase();
  return (["info", "low", "medium", "high", "critical"] as Severity[]).includes(v as Severity)
    ? (v as Severity)
    : "info";
}

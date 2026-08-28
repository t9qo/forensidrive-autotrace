import type { RiskBand } from "@/domain";
import type { StatusTone } from "./status";
import type { RiskFactorCategory } from "@/domain";

/**
 * 0–100 fraud-risk score → band. Boundaries live here only.
 *
 * Aligned with the backend deterministic engine v1
 * (`src/server/domain/risk-engine.ts` · `docs/risk-scoring.md`):
 *   LOW 0..24 · MEDIUM 25..49 · HIGH 50..74 · CRITICAL 75..100
 */
export function riskBandFromScore(value: number): RiskBand {
  if (value >= 75) return "critical";
  if (value >= 50) return "high";
  if (value >= 25) return "medium";
  return "low";
}

export const RISK_BAND_RANGE: Record<RiskBand, [number, number]> = {
  low: [0, 24],
  medium: [25, 49],
  high: [50, 74],
  critical: [75, 100],
};

/** Marker positions (score values) for the risk meter ticks. */
export const RISK_BAND_THRESHOLDS = [25, 50, 75] as const;

export interface RiskBandMeta {
  labelAr: string;
  labelEn: string;
  tone: StatusTone;
}

export const RISK_BAND_META: Record<RiskBand, RiskBandMeta> = {
  low: { labelAr: "مخاطر منخفضة", labelEn: "Low risk", tone: "success" },
  medium: { labelAr: "مخاطر متوسطة", labelEn: "Medium risk", tone: "warning" },
  high: { labelAr: "مخاطر مرتفعة", labelEn: "High risk", tone: "danger" },
  critical: { labelAr: "مخاطر حرِجة", labelEn: "Critical risk", tone: "critical" },
};

export const RISK_FACTOR_CATEGORY_META: Record<
  RiskFactorCategory,
  { labelAr: string; labelEn: string }
> = {
  claims_history: { labelAr: "سجل المطالبات", labelEn: "Claims history" },
  telematics: { labelAr: "بيانات المركبة", labelEn: "Telematics" },
  security: { labelAr: "أمن المعلومات", labelEn: "Security" },
  evidence: { labelAr: "الأدلة", labelEn: "Evidence" },
  repair_network: { labelAr: "شبكة الإصلاح", labelEn: "Repair network" },
  identity: { labelAr: "الهوية", labelEn: "Identity" },
  financial: { labelAr: "مالي", labelEn: "Financial" },
  behavioural: { labelAr: "سلوكي", labelEn: "Behavioural" },
};

/**
 * Backend v1 fraud-rule factor types → Arabic labels + our category.
 * Used by the wire→domain mapper so a `live` risk assessment renders in Arabic.
 * See `docs/risk-scoring.md`.
 */
export const RISK_FACTOR_TYPE_META: Record<
  string,
  { labelAr: string; category: RiskFactorCategory }
> = {
  MULTIPLE_RECENT_CLAIMS: {
    labelAr: "مطالبتان أو أكثر خلال ٩٠ يوماً",
    category: "claims_history",
  },
  VEHICLE_TELEMETRY_ANOMALY: {
    labelAr: "شذوذ في بيانات تتبّع المركبة",
    category: "telematics",
  },
  CRITICAL_WAZUH_ALERT: {
    labelAr: "تنبيه Wazuh حرِج مرتبط بسياق المطالبة",
    category: "security",
  },
  EVIDENCE_METADATA_MISMATCH: {
    labelAr: "عدم تطابق بيانات الدليل الوصفية / فشل التحقق",
    category: "evidence",
  },
  SUSPICIOUS_REPAIR_NETWORK: {
    labelAr: "مزوّد الإصلاح ضمن شبكة تحت المراقبة",
    category: "repair_network",
  },
};

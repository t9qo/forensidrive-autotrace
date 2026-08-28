import type { Scenario, ScenarioInputs, ScenarioResult } from "@/domain";
import { riskBandFromScore } from "@/lib/constants/risk";
import { isoMinus } from "../lib";
import { userRef } from "./users";

/**
 * Deterministic reference scoring model for the Scenario Lab.
 *
 * This lives in the frontend ONLY to make the lab interactive during the
 * frontend phase. When the backend risk engine is available, `computeScenario`
 * is replaced by an API call and this function is deleted — the inputs/outputs
 * shape already matches the contract.
 */
export function computeScenario(inputs: ScenarioInputs): ScenarioResult {
  const factors: ScenarioResult["riskScore"]["factors"] = [];

  if (inputs.priorClaimsCount >= 3 && inputs.priorClaimsWindowDays <= 60) {
    factors.push({
      id: "s-claims",
      weight: 30,
      category: "claims_history",
      label: `مطالبات متعددة (${inputs.priorClaimsCount}) خلال ${inputs.priorClaimsWindowDays} يوماً`,
      references: [],
    });
  } else if (inputs.priorClaimsCount === 2) {
    factors.push({
      id: "s-claims",
      weight: 12,
      category: "claims_history",
      label: "مطالبتان سابقتان خلال النافذة",
      references: [],
    });
  }

  if (inputs.telematicsAnomaly) {
    factors.push({
      id: "s-telematics",
      weight: 18,
      category: "telematics",
      label: "شذوذ في بيانات تتبّع المركبة",
      references: [],
    });
  }
  if (inputs.gpsSpoofingSuspected || !inputs.gpsConsistent) {
    factors.push({
      id: "s-gps",
      weight: 12,
      category: "telematics",
      label: "عدم اتساق بيانات الموقع / اشتباه انتحال",
      references: [],
    });
  }
  if (inputs.vehicleSpeedKph >= 70) {
    factors.push({
      id: "s-speed",
      weight: 6,
      category: "telematics",
      label: `سرعة عالية وقت الحادث (${Math.round(inputs.vehicleSpeedKph)} كم/س)`,
      references: [],
    });
  }

  const sevWeight: Record<ScenarioInputs["alertSeverity"], number> = {
    critical: 15,
    high: 10,
    medium: 5,
    low: 1,
    info: 0,
  };
  const sevLabelAr: Record<ScenarioInputs["alertSeverity"], string> = {
    critical: "حرِج",
    high: "مرتفع",
    medium: "متوسط",
    low: "منخفض",
    info: "معلوماتي",
  };
  if (sevWeight[inputs.alertSeverity] > 0) {
    factors.push({
      id: "s-alert",
      weight: sevWeight[inputs.alertSeverity],
      category: "security",
      label: `تنبيه Wazuh بخطورة ${sevLabelAr[inputs.alertSeverity]}`,
      references: [],
    });
  }

  const integrityWeight: Record<ScenarioInputs["evidenceIntegrity"], number> = {
    failed: 14,
    unverified: 6,
    pending: 2,
    verified: 0,
  };
  const integrityLabelAr: Record<ScenarioInputs["evidenceIntegrity"], string> = {
    failed: "فشل التحقق من سلامة الأدلة",
    unverified: "أدلة غير مُتحقَّق منها",
    pending: "التحقق من سلامة الأدلة قيد الإجراء",
    verified: "تم التحقق من سلامة الأدلة",
  };
  if (integrityWeight[inputs.evidenceIntegrity] > 0) {
    factors.push({
      id: "s-evidence",
      weight: integrityWeight[inputs.evidenceIntegrity],
      category: "evidence",
      label: integrityLabelAr[inputs.evidenceIntegrity],
      references: [],
    });
  }

  if (inputs.repairNetworkFlagged) {
    factors.push({
      id: "s-repair",
      weight: 10,
      category: "repair_network",
      label: "شبكة إصلاح مشبوهة",
      references: [],
    });
  }

  if (inputs.policyholderTenureMonths < 6) {
    factors.push({
      id: "s-tenure",
      weight: 8,
      category: "behavioural",
      label: "حداثة العلاقة التأمينية (< ٦ أشهر)",
      references: [],
    });
  }

  if (inputs.claimAmount.value >= 100000) {
    factors.push({
      id: "s-amount",
      weight: 6,
      category: "financial",
      label: "مبلغ مطالبة مرتفع",
      references: [],
    });
  }

  const value = Math.max(0, Math.min(100, factors.reduce((s, f) => s + f.weight, 0)));
  const band = riskBandFromScore(value);

  const recommendation =
    value >= 80
      ? "open_investigation"
      : value >= 60
        ? "request_documents"
        : value >= 35
          ? "monitor"
          : "no_action";

  const narrative =
    value >= 80
      ? "المدخلات المُحاكاة تُنتج درجة مخاطر حرِجة تستدعي فتح تحقيق كامل."
      : value >= 60
        ? "المدخلات المُحاكاة تُنتج مخاطر مرتفعة؛ يُنصح بطلب مستندات إضافية قبل الصرف."
        : value >= 35
          ? "المدخلات المُحاكاة تُنتج مخاطر متوسطة؛ يمكن المتابعة مع مراقبة."
          : "المدخلات المُحاكاة لا تُظهر مؤشرات احتيال جوهرية.";

  return {
    riskScore: {
      value,
      band,
      baseline: 0,
      factors,
      modelVersion: "frd-risk-sim-2026.07",
      provenance: "simulation",
      computedAt: new Date().toISOString(),
      simulated: true,
    },
    narrative,
    recommendation,
  };
}

export const DEFAULT_SCENARIO_INPUTS: ScenarioInputs = {
  claimAmount: { value: 84500, currency: "SAR" },
  vehicleSpeedKph: 80,
  gpsConsistent: false,
  gpsSpoofingSuspected: true,
  alertSeverity: "critical",
  priorClaimsCount: 3,
  priorClaimsWindowDays: 45,
  evidenceIntegrity: "failed",
  telematicsAnomaly: true,
  repairNetworkFlagged: true,
  policyholderTenureMonths: 14,
};

export const MOCK_SCENARIOS: Scenario[] = [
  {
    id: "scn-1",
    name: "محاكاة CLM-2026-004871 — خفض عدد المطالبات السابقة",
    baselineClaimId: "clm-4871",
    inputs: { ...DEFAULT_SCENARIO_INPUTS, priorClaimsCount: 1 },
    result: computeScenario({ ...DEFAULT_SCENARIO_INPUTS, priorClaimsCount: 1 }),
    createdBy: userRef("usr-102"),
    createdAt: isoMinus({ days: 1, hours: 3 }),
  },
];

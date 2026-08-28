import type { ScenarioInputs, ScenarioRecommendation } from "@/domain";

/** Starting point for the Scenario Lab form (a plausible high-risk claim). */
export const SCENARIO_DEFAULTS: ScenarioInputs = {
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

export const RECOMMENDATION_META: Record<
  ScenarioRecommendation,
  { labelAr: string; tone: "success" | "warning" | "danger" | "critical" }
> = {
  no_action: { labelAr: "لا إجراء", tone: "success" },
  monitor: { labelAr: "مراقبة", tone: "warning" },
  request_documents: { labelAr: "طلب مستندات إضافية", tone: "danger" },
  open_investigation: { labelAr: "فتح تحقيق", tone: "critical" },
};

export const RISK_RULE_VERSION = "fraud-rules/1.0.0";

export type AlertSeverity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Provenance = "OPERATIONAL" | "SIMULATION";

export interface RiskInputs {
  priorClaimsCount: number;
  priorClaimsWindowDays: number;
  telematicsAnomaly: boolean;
  highestAlertSeverity: AlertSeverity;
  evidenceIntegrityFailure: boolean;
  repairNetworkFlagged: boolean;
}

export interface RiskReference {
  type: "CLAIM" | "ALERT" | "EVIDENCE" | "ENTITY" | "TELEMETRY";
  id: string;
  label?: string;
}

export interface RiskFactorResult {
  factorType:
    | "MULTIPLE_RECENT_CLAIMS"
    | "VEHICLE_TELEMETRY_ANOMALY"
    | "CRITICAL_WAZUH_ALERT"
    | "EVIDENCE_METADATA_MISMATCH"
    | "SUSPICIOUS_REPAIR_NETWORK";
  description: string;
  weight: number;
  source: string;
  confidence: number;
  references: RiskReference[];
}

export interface RiskAssessmentResult {
  score: number;
  rawTotal: number;
  baseline: number;
  riskLevel: RiskLevel;
  modelOrRuleVersion: typeof RISK_RULE_VERSION;
  provenance: Provenance;
  factors: RiskFactorResult[];
}

export interface RiskEvidenceReferences {
  priorClaims?: RiskReference[];
  telemetry?: RiskReference[];
  alerts?: RiskReference[];
  evidence?: RiskReference[];
  repairNetwork?: RiskReference[];
}

export function riskLevelFor(score: number): RiskLevel {
  if (score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MEDIUM";
  return "LOW";
}

export function assessFraudRisk(
  inputs: RiskInputs,
  options: {
    baseline?: number;
    provenance?: Provenance;
    references?: RiskEvidenceReferences;
  } = {},
): RiskAssessmentResult {
  if (!Number.isInteger(inputs.priorClaimsCount) || inputs.priorClaimsCount < 0) {
    throw new TypeError("priorClaimsCount must be a non-negative integer");
  }
  if (!Number.isInteger(inputs.priorClaimsWindowDays) || inputs.priorClaimsWindowDays < 1) {
    throw new TypeError("priorClaimsWindowDays must be a positive integer");
  }

  const references = options.references ?? {};
  const factors: RiskFactorResult[] = [];
  if (inputs.priorClaimsCount >= 2 && inputs.priorClaimsWindowDays <= 90) {
    factors.push({ factorType: "MULTIPLE_RECENT_CLAIMS", description: "Two or more prior claims within 90 days", weight: 30, source: "CLAIMS_HISTORY", confidence: 1, references: references.priorClaims ?? [] });
  }
  if (inputs.telematicsAnomaly) {
    factors.push({ factorType: "VEHICLE_TELEMETRY_ANOMALY", description: "Vehicle telemetry anomaly detected", weight: 18, source: "TELEMETRY", confidence: 1, references: references.telemetry ?? [] });
  }
  if (inputs.highestAlertSeverity === "CRITICAL") {
    factors.push({ factorType: "CRITICAL_WAZUH_ALERT", description: "Critical Wazuh alert linked to the claim context", weight: 15, source: "WAZUH", confidence: 1, references: references.alerts ?? [] });
  }
  if (inputs.evidenceIntegrityFailure) {
    factors.push({ factorType: "EVIDENCE_METADATA_MISMATCH", description: "Evidence metadata or integrity verification mismatch", weight: 14, source: "EVIDENCE", confidence: 1, references: references.evidence ?? [] });
  }
  if (inputs.repairNetworkFlagged) {
    factors.push({ factorType: "SUSPICIOUS_REPAIR_NETWORK", description: "Repair provider belongs to a flagged network", weight: 10, source: "REPAIR_NETWORK", confidence: 1, references: references.repairNetwork ?? [] });
  }

  const baseline = options.baseline ?? 0;
  if (!Number.isInteger(baseline)) throw new TypeError("baseline must be an integer");
  const rawTotal = baseline + factors.reduce((sum, factor) => sum + factor.weight, 0);
  const score = Math.min(100, Math.max(0, rawTotal));
  return {
    score,
    rawTotal,
    baseline,
    riskLevel: riskLevelFor(score),
    modelOrRuleVersion: RISK_RULE_VERSION,
    provenance: options.provenance ?? "OPERATIONAL",
    factors,
  };
}

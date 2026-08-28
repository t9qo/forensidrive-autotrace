import { describe, expect, it } from "vitest";
import { assessFraudRisk, riskLevelFor } from "./risk-engine";

const allSignals = {
  priorClaimsCount: 2,
  priorClaimsWindowDays: 90,
  telematicsAnomaly: true,
  highestAlertSeverity: "CRITICAL" as const,
  evidenceIntegrityFailure: true,
  repairNetworkFlagged: true,
};

describe("risk engine v1", () => {
  it("reproduces the explainable 87 point example deterministically", () => {
    const first = assessFraudRisk(allSignals);
    const second = assessFraudRisk(allSignals);
    expect(first).toEqual(second);
    expect(first.score).toBe(87);
    expect(first.rawTotal).toBe(87);
    expect(first.riskLevel).toBe("CRITICAL");
    expect(first.factors.map((factor) => [factor.factorType, factor.weight])).toEqual([
      ["MULTIPLE_RECENT_CLAIMS", 30],
      ["VEHICLE_TELEMETRY_ANOMALY", 18],
      ["CRITICAL_WAZUH_ALERT", 15],
      ["EVIDENCE_METADATA_MISMATCH", 14],
      ["SUSPICIOUS_REPAIR_NETWORK", 10],
    ]);
  });

  it("clamps without hiding the raw total and marks simulations", () => {
    const result = assessFraudRisk(allSignals, { baseline: 40, provenance: "SIMULATION" });
    expect(result.rawTotal).toBe(127);
    expect(result.score).toBe(100);
    expect(result.provenance).toBe("SIMULATION");
  });

  it("uses stable inclusive risk boundaries", () => {
    expect([24, 25, 49, 50, 74, 75].map(riskLevelFor)).toEqual(["LOW", "MEDIUM", "MEDIUM", "HIGH", "HIGH", "CRITICAL"]);
  });
});

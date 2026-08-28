import { describe, expect, it } from "vitest";
import { normalizeWazuhAlert, severityForWazuhLevel } from "./wazuh-normalizer";

const payload = {
  id: "1717328221.92841",
  timestamp: "2026-08-27T10:51:12+03:00",
  rule: { id: "100421", level: 14, description: "Vehicle gateway configuration changed", groups: ["syscheck", "vehicle_gateway"], mitre: { id: ["T1562.001"], tactic: ["Defense Evasion"] } },
  agent: { id: "007", name: "VEH-GW-007", ip: "10.8.0.7" },
  manager: { name: "wazuh-prod-1" },
  decoder: { name: "syscheck_integrity_changed" },
  location: "/etc/vehicle-gateway/config.json",
  full_log: "must not be retained by the normalized raw metadata",
  api_key: "must-not-leak",
};

describe("Wazuh normalizer", () => {
  it("maps selected fields and excludes arbitrary raw payload/secrets", () => {
    const alert = normalizeWazuhAlert("wazuh-primary", payload);
    expect(alert.severity).toBe("CRITICAL");
    expect(alert.timestamp).toBe("2026-08-27T07:51:12.000Z");
    expect(alert.rawMetadata).toEqual({ manager: "wazuh-prod-1" });
    expect(JSON.stringify(alert)).not.toContain("must-not-leak");
    expect(alert.mitre?.ids).toEqual(["T1562.001"]);
  });

  it("has an exhaustive, stable level mapping", () => {
    expect([0, 4, 7, 10, 13, 16].map(severityForWazuhLevel)).toEqual(["INFO", "LOW", "MEDIUM", "HIGH", "CRITICAL", "CRITICAL"]);
  });

  it("rejects malformed source payloads", () => {
    expect(() => normalizeWazuhAlert("primary", { ...payload, rule: { ...payload.rule, level: 17 } })).toThrow(/0 to 16/);
    expect(() => normalizeWazuhAlert("primary", { ...payload, agent: {} })).toThrow(/agent.id/);
  });
});


import { describe, expect, it } from "vitest";
import { VerticalSliceService, type EvidenceRecord, type InvestigationRecord, type TimelineRecord, type VerticalSliceUnitOfWork } from "./vertical-slice-service";
import type { AuthorizationContext } from "../domain/authorization";
import type { RiskAssessmentResult } from "../domain/risk-engine";
import type { NormalizedWazuhAlert } from "../integrations/wazuh-normalizer";

class MemoryUnitOfWork implements VerticalSliceUnitOfWork {
  investigations = new Map<string, InvestigationRecord>();
  risks = new Map<string, RiskAssessmentResult>();
  evidence = new Map<string, EvidenceRecord>();
  alerts = new Map<string, NormalizedWazuhAlert>();
  links: Array<[string, string]> = [];
  timeline: TimelineRecord[] = [];
  async saveRiskAssessment(claimId: string, result: RiskAssessmentResult) { this.risks.set(claimId, result); }
  async findActiveInvestigationByClaim(claimId: string) { return [...this.investigations.values()].find((item) => item.claimId === claimId && item.status !== "CLOSED"); }
  async getInvestigation(id: string) { return this.investigations.get(id); }
  async saveInvestigation(value: InvestigationRecord) { this.investigations.set(value.id, value); }
  async saveEvidence(value: EvidenceRecord) { this.evidence.set(value.id, value); }
  async saveWazuhAlert(value: NormalizedWazuhAlert) { this.alerts.set(value.sourceAlertId, value); }
  async linkAlert(investigationId: string, alertId: string) { this.links.push([investigationId, alertId]); }
  async appendTimeline(value: TimelineRecord) { this.timeline.push(value); }
  async transaction<T>(work: () => Promise<T>) { return work(); }
}

const manager: AuthorizationContext = { actorId: "manager-1", tenantId: "tenant-1", roles: ["INVESTIGATION_MANAGER"], active: true };

describe("first application vertical slice", () => {
  it("connects claim risk, case, evidence, Wazuh and one timeline", async () => {
    const memory = new MemoryUnitOfWork();
    const service = new VerticalSliceService(memory);
    const risk = await service.assessClaimRisk(manager, "claim-1", {
      priorClaimsCount: 2, priorClaimsWindowDays: 60, telematicsAnomaly: true,
      highestAlertSeverity: "CRITICAL", evidenceIntegrityFailure: false, repairNetworkFlagged: false,
    });
    expect(risk.score).toBe(63);

    const investigation = await service.openClaimInvestigation(manager, {
      id: "case-1", caseRef: "CASE-2026-000124", claimId: "claim-1",
      title: "Suspected staged collision", priority: "HIGH", ownerId: "manager-1",
    });
    const scopedManager = { ...manager, investigationMemberIds: new Set([investigation.id]), ownedInvestigationIds: new Set([investigation.id]) };
    await service.transitionInvestigation(scopedManager, investigation.id, 1, "TRIAGE", {});
    const evidence = await service.acquireEvidence(scopedManager, investigation.id, "evidence-1", "dashcam.mp4", new TextEncoder().encode("fixture bytes"), "request-1");
    expect(evidence.custody.map((event) => event.action)).toEqual(["UPLOADED", "HASHED"]);

    const alert = await service.ingestAndLinkWazuhAlert(scopedManager, "primary", {
      id: "wazuh-1", timestamp: "2026-08-27T08:00:00Z",
      rule: { id: "100421", level: 14, description: "Gateway configuration changed", groups: ["syscheck"] },
      agent: { id: "007", name: "VEH-GW-007" },
    }, investigation.id);
    expect(alert.severity).toBe("CRITICAL");
    expect(memory.links).toEqual([["case-1", "wazuh-1"]]);
    expect(memory.timeline.map((event) => event.source)).toEqual(["CLAIM", "INVESTIGATION", "EVIDENCE", "WAZUH"]);
  });

  it("prevents a second active case for the same claim", async () => {
    const memory = new MemoryUnitOfWork();
    const service = new VerticalSliceService(memory);
    const command = { id: "case-1", caseRef: "CASE-2026-000124", claimId: "claim-1", title: "First case", priority: "HIGH" as const, ownerId: "manager-1" };
    await service.openClaimInvestigation(manager, command);
    await expect(service.openClaimInvestigation(manager, { ...command, id: "case-2", caseRef: "CASE-2026-000125" })).rejects.toThrow(/already has/);
  });
});


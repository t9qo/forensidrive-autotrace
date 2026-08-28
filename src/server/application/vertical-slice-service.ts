import { randomUUID } from "node:crypto";
import { assertAuthorized, type AuthorizationContext } from "../domain/authorization";
import { appendCustodyEvent, sha256, validateEvidenceFilename, type CustodyEvent } from "../domain/evidence-integrity";
import { assertInvestigationTransition, type InvestigationStatus, type TransitionContext } from "../domain/investigation-state-machine";
import { assessFraudRisk, type RiskAssessmentResult, type RiskInputs } from "../domain/risk-engine";
import { normalizeWazuhAlert, type NormalizedWazuhAlert } from "../integrations/wazuh-normalizer";

export interface InvestigationRecord {
  id: string;
  tenantId: string;
  claimId: string;
  caseRef: string;
  title: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  ownerId: string;
  status: InvestigationStatus;
  memberIds: ReadonlySet<string>;
  version: number;
}
export interface EvidenceRecord {
  id: string;
  tenantId: string;
  investigationId: string;
  filename: string;
  sizeBytes: number;
  sha256: string;
  integrityStatus: "VERIFIED" | "FAILED";
  custody: readonly CustodyEvent[];
}
export interface TimelineRecord {
  id: string;
  investigationId: string;
  timestamp: string;
  source: "CLAIM" | "EVIDENCE" | "WAZUH" | "INVESTIGATION";
  sourceReference: string;
  eventType: string;
  title: string;
  metadata: Readonly<Record<string, string | number | boolean>>;
}

export interface VerticalSliceUnitOfWork {
  saveRiskAssessment(claimId: string, result: RiskAssessmentResult): Promise<void>;
  findActiveInvestigationByClaim(claimId: string): Promise<InvestigationRecord | undefined>;
  getInvestigation(id: string): Promise<InvestigationRecord | undefined>;
  saveInvestigation(investigation: InvestigationRecord): Promise<void>;
  saveEvidence(evidence: EvidenceRecord): Promise<void>;
  saveWazuhAlert(alert: NormalizedWazuhAlert): Promise<void>;
  linkAlert(investigationId: string, sourceAlertId: string): Promise<void>;
  appendTimeline(event: TimelineRecord): Promise<void>;
  transaction<T>(work: () => Promise<T>): Promise<T>;
}

/**
 * Application orchestration for the first slice. HTTP adapters validate DTOs,
 * establish the trusted auth/request context, then call these commands.
 */
export class VerticalSliceService {
  constructor(private readonly uow: VerticalSliceUnitOfWork) {}

  async assessClaimRisk(context: AuthorizationContext, claimId: string, inputs: RiskInputs): Promise<RiskAssessmentResult> {
    assertAuthorized(context, "risk.generate", { tenantId: context.tenantId });
    const result = assessFraudRisk(inputs);
    await this.uow.saveRiskAssessment(claimId, result);
    return result;
  }

  async openClaimInvestigation(
    context: AuthorizationContext,
    command: { id: string; caseRef: string; claimId: string; title: string; priority: InvestigationRecord["priority"]; ownerId: string },
  ): Promise<InvestigationRecord> {
    assertAuthorized(context, "investigation.create", { tenantId: context.tenantId });
    if (await this.uow.findActiveInvestigationByClaim(command.claimId)) {
      throw new Error("Claim already has an active investigation");
    }
    const investigation: InvestigationRecord = {
      id: command.id,
      tenantId: context.tenantId,
      claimId: command.claimId,
      caseRef: command.caseRef,
      title: command.title,
      priority: command.priority,
      ownerId: command.ownerId,
      status: "NEW",
      memberIds: new Set([command.ownerId]),
      version: 1,
    };
    await this.uow.transaction(async () => {
      await this.uow.saveInvestigation(investigation);
      await this.uow.appendTimeline({ id: randomUUID(), investigationId: investigation.id, timestamp: new Date().toISOString(), source: "CLAIM", sourceReference: command.claimId, eventType: "INVESTIGATION_OPENED", title: command.title, metadata: { caseRef: command.caseRef } });
    });
    return investigation;
  }

  async transitionInvestigation(
    context: AuthorizationContext,
    investigationId: string,
    expectedVersion: number,
    to: InvestigationStatus,
    transitionContext: TransitionContext,
  ): Promise<InvestigationRecord> {
    const current = await this.uow.getInvestigation(investigationId);
    if (!current || current.tenantId !== context.tenantId) throw new Error("Investigation not found");
    assertAuthorized(context, to === "CLOSED" ? "investigation.close" : "investigation.transition", { tenantId: current.tenantId, investigationId });
    if (current.version !== expectedVersion) throw new Error("Investigation version conflict");
    assertInvestigationTransition(current.status, to, transitionContext);
    const updated = { ...current, status: to, version: current.version + 1 };
    await this.uow.transaction(async () => {
      await this.uow.saveInvestigation(updated);
      await this.uow.appendTimeline({ id: randomUUID(), investigationId, timestamp: new Date().toISOString(), source: "INVESTIGATION", sourceReference: `v${updated.version}`, eventType: "STATUS_CHANGED", title: `${current.status} -> ${to}`, metadata: {} });
    });
    return updated;
  }

  async acquireEvidence(
    context: AuthorizationContext,
    investigationId: string,
    evidenceId: string,
    filename: string,
    bytes: Uint8Array,
    requestId: string,
  ): Promise<EvidenceRecord> {
    const investigation = await this.uow.getInvestigation(investigationId);
    if (!investigation || investigation.tenantId !== context.tenantId) throw new Error("Investigation not found");
    assertAuthorized(context, "evidence.upload", { tenantId: context.tenantId, investigationId });
    const digest = sha256(bytes);
    const occurredAt = new Date().toISOString();
    let custody: readonly CustodyEvent[] = [];
    custody = appendCustodyEvent(custody, { id: randomUUID(), evidenceId, action: "UPLOADED", actorId: context.actorId, occurredAt, requestId, purpose: "Investigation acquisition" });
    custody = appendCustodyEvent(custody, { id: randomUUID(), evidenceId, action: "HASHED", actorId: context.actorId, occurredAt, requestId, hashAtCheckpoint: digest });
    const evidence: EvidenceRecord = { id: evidenceId, tenantId: context.tenantId, investigationId, filename: validateEvidenceFilename(filename), sizeBytes: bytes.byteLength, sha256: digest, integrityStatus: "VERIFIED", custody };
    await this.uow.transaction(async () => {
      await this.uow.saveEvidence(evidence);
      await this.uow.appendTimeline({ id: randomUUID(), investigationId, timestamp: occurredAt, source: "EVIDENCE", sourceReference: evidenceId, eventType: "EVIDENCE_HASHED", title: "Evidence acquired and hashed", metadata: { algorithm: "SHA-256", sizeBytes: bytes.byteLength } });
    });
    return evidence;
  }

  async ingestAndLinkWazuhAlert(
    context: AuthorizationContext,
    sourceInstanceId: string,
    payload: unknown,
    investigationId: string,
  ): Promise<NormalizedWazuhAlert> {
    const investigation = await this.uow.getInvestigation(investigationId);
    if (!investigation || investigation.tenantId !== context.tenantId) throw new Error("Investigation not found");
    assertAuthorized(context, "alert.link", { tenantId: context.tenantId, investigationId });
    const alert = normalizeWazuhAlert(sourceInstanceId, payload);
    await this.uow.transaction(async () => {
      await this.uow.saveWazuhAlert(alert);
      await this.uow.linkAlert(investigationId, alert.sourceAlertId);
      await this.uow.appendTimeline({ id: randomUUID(), investigationId, timestamp: alert.timestamp, source: "WAZUH", sourceReference: alert.sourceAlertId, eventType: "ALERT_LINKED", title: alert.ruleDescription, metadata: { ruleId: alert.ruleId, ruleLevel: alert.ruleLevel, severity: alert.severity } });
    });
    return alert;
  }
}

import type {
  Claim,
  ChainOfCustodyEntry,
  CustodyAction,
  DashboardSummary,
  Evidence,
  EvidenceSource,
  Investigation,
  RiskInputs,
  RiskScore,
  ScenarioInputs,
  ScenarioResult,
  Severity,
  TimelineEvent,
  TimelineEventCategory,
  UserRef,
  WazuhAlert,
} from "@/domain";
import { riskBandFromScore } from "@/lib/constants/risk";
import { caseStatusFromWire, claimStatusFromWire } from "@/lib/constants/status";
import { severityFromWire } from "@/lib/constants/severity";
import type {
  WireClaimDetail,
  WireDashboardSummary,
  WireEvidenceDetail,
  WireInvestigationDetail,
  WireRiskAssessment,
  WireScenarioResult,
  WireTimelineEvent,
  WireWazuhAlert,
} from "./wire";

/* ---------------------------------------------------------------------------
 * wire (SCREAMING_SNAKE, thin) → frontend domain model (lowercase, UI-shaped)
 * ------------------------------------------------------------------------- */

/** Placeholder actor when the backend gives only a uuid (no user directory yet). */
function actorRef(id: string | undefined, name?: string): UserRef {
  return { id: id ?? "unknown", name: name ?? "—", role: "analyst" };
}

const RISK_SOURCE_TO_CATEGORY: Record<string, RiskScore["factors"][number]["category"]> = {
  CLAIMS_HISTORY: "claims_history",
  TELEMETRY: "telematics",
  WAZUH: "security",
  SECURITY: "security",
  EVIDENCE: "evidence",
  REPAIR_NETWORK: "repair_network",
  IDENTITY: "identity",
  FINANCIAL: "financial",
  BEHAVIOURAL: "behavioural",
};

const RISK_REF_TYPE: Record<string, "claim" | "alert" | "evidence" | "entity" | "telemetry"> = {
  CLAIM: "claim",
  ALERT: "alert",
  EVIDENCE: "evidence",
  ENTITY: "entity",
  TELEMETRY: "telemetry",
};

export function mapRiskAssessment(w: WireRiskAssessment): RiskScore {
  const simulated = w.provenance === "SIMULATION";
  return {
    id: w.id,
    value: w.score,
    band: riskBandFromScore(w.score),
    baseline: w.baseline,
    rawTotal: w.rawTotal ?? w.baseline + w.factors.reduce((s, f) => s + f.weight, 0),
    modelVersion: w.modelOrRuleVersion,
    computedAt: w.generatedAt ?? new Date().toISOString(),
    provenance: simulated ? "simulation" : "operational",
    simulated,
    factors: w.factors.map((f, i) => ({
      id: `${f.factorType}-${i}`,
      factorType: f.factorType,
      weight: f.weight,
      category: RISK_SOURCE_TO_CATEGORY[f.source] ?? "behavioural",
      label: f.description,
      confidence: f.confidence,
      references: f.references.map((r) => ({
        type: RISK_REF_TYPE[r.type] ?? "entity",
        id: r.id,
        label: r.label,
      })),
    })),
  };
}

export function mapClaimDetail(w: WireClaimDetail): Claim {
  return {
    id: w.id,
    claimId: w.claimId,
    status: claimStatusFromWire(w.status),
    policyId: w.policyId,
    vehicleId: w.vehicleId,
    accidentId: w.accidentId,
    claimAmount: { value: w.claimAmount.value, currency: w.claimAmount.currency },
    assignedInvestigatorId: w.assignedInvestigatorId,
    assignedInvestigator: w.assignedInvestigatorId
      ? actorRef(w.assignedInvestigatorId)
      : undefined,
    linkedCaseId: w.linkedInvestigationId,
    policyholder: w.insuredPartyId ? { id: w.insuredPartyId, name: "—" } : undefined,
    fraudRisk: mapRiskAssessment(w.riskAssessment),
  };
}

export function mapInvestigationDetail(w: WireInvestigationDetail): Investigation {
  return {
    id: w.id,
    caseId: w.caseId,
    title: w.title,
    status: caseStatusFromWire(w.status),
    priority: w.priority.toLowerCase() as Investigation["priority"],
    disposition: w.disposition
      ? (w.disposition.toLowerCase() as Investigation["disposition"])
      : undefined,
    version: w.version,
    ownerId: w.ownerId,
    memberIds: w.memberIds,
    leadInvestigator: actorRef(w.ownerId),
    analysts: w.memberIds.filter((id) => id !== w.ownerId).map((id) => actorRef(id)),
    linkedClaimId: w.linkedClaimId,
    linkedVehicleId: w.linkedVehicleId,
    linkedEvidenceIds: [],
    linkedAlertIds: [],
    linkedEntityIds: [],
    findingCount: w.findingCount,
    evidenceCount: w.evidenceCount,
    alertCount: w.alertCount,
    openTaskCount: 0,
  };
}

const CUSTODY_ACTION: Record<string, CustodyAction> = {
  COLLECTED: "acquired",
  UPLOADED: "acquired",
  HASHED: "hashed",
  ACCESSED: "analyzed",
  DOWNLOADED: "released",
  TRANSFERRED: "transferred",
  VERIFIED: "verified",
  VERIFICATION_FAILED: "integrity_check_failed",
  EXPORTED: "released",
};

const EVIDENCE_SOURCE: Record<string, EvidenceSource> = {
  DEVICE_EXTRACTION: "device_extraction",
  CCTV: "cctv",
  DASHCAM: "dashcam",
  TELEMATICS: "telematics",
  DOCUMENT_UPLOAD: "document_upload",
  NETWORK_CAPTURE: "network_capture",
  MOBILE_FORENSICS: "mobile_forensics",
  EXTERNAL_PARTNER: "external_partner",
  FIELD_PHOTO: "field_photo",
};

export function mapCustodyEvent(w: WireEvidenceDetail["chainOfCustody"][number]): ChainOfCustodyEntry {
  return {
    id: w.id,
    at: w.occurredAt,
    actor: actorRef(w.actorId),
    action: CUSTODY_ACTION[w.action] ?? "analyzed",
    hashAtCheckpoint: w.hashAtCheckpoint,
    note: w.purpose,
  };
}

export function mapEvidenceDetail(w: WireEvidenceDetail): Evidence {
  return {
    id: w.id,
    evidenceId: w.evidenceId,
    investigationId: w.investigationId,
    caseId: w.investigationId,
    filename: w.originalFilename,
    sha256: w.sha256,
    mimeType: w.mimeType,
    sizeBytes: w.sizeBytes,
    source: EVIDENCE_SOURCE[w.source] ?? "document_upload",
    acquiredBy: actorRef(w.acquiredBy),
    acquiredAt: w.acquisitionTimestamp,
    integrityStatus: w.integrityStatus.toLowerCase() as Evidence["integrityStatus"],
    classification: w.classification
      ? (w.classification.toLowerCase() as Evidence["classification"])
      : undefined,
    sealed: w.chainOfCustody.some((e) => e.action === "VERIFIED"),
    chainOfCustody: w.chainOfCustody.map(mapCustodyEvent),
    tags: [],
  };
}

const TIMELINE_CATEGORY: Record<string, TimelineEventCategory> = {
  CLAIM: "policy",
  ACCIDENT: "incident",
  EVIDENCE: "evidence",
  WAZUH: "security_alert",
  INVESTIGATION: "investigator_action",
  FINDING: "investigator_action",
  USER_ACTIVITY: "investigator_action",
  VEHICLE_TELEMETRY: "telematics",
};

export function mapTimelineEvent(w: WireTimelineEvent): TimelineEvent {
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(w.metadata ?? {})) {
    fields[k] = typeof v === "string" ? v : JSON.stringify(v);
  }
  return {
    id: w.id,
    sourceId: w.source,
    sourceLabel: w.source,
    at: w.timestamp,
    title: w.title,
    category: TIMELINE_CATEGORY[w.source] ?? "system",
    description: w.description,
    fields,
    linkedEntityIds: [],
    linkedEvidenceIds:
      w.source === "EVIDENCE" && w.sourceReference ? [w.sourceReference.split(":")[0]!] : [],
    linkedAlertIds:
      w.source === "WAZUH" && w.sourceReference ? [w.sourceReference] : [],
    annotations: { flagged: false, tags: [w.eventType], comments: [] },
  };
}

export function mapWazuhAlert(w: WireWazuhAlert): WazuhAlert {
  return {
    id: w.id,
    sourceAlertId: w.sourceAlertId,
    ruleId: w.ruleId,
    ruleLevel: w.ruleLevel,
    severity: severityFromWire(w.severity),
    ruleDescription: w.ruleDescription,
    ruleGroups: w.ruleGroups,
    agent: w.agent,
    timestamp: w.timestamp,
    location: w.location,
    rawMetadata: w.rawMetadata,
    normalizerVersion: w.normalizerVersion,
    status: "new",
    linkedCaseId: w.linkedInvestigationId,
  };
}

const RECOMMENDATION: Record<string, ScenarioResult["recommendation"]> = {
  NO_ACTION: "no_action",
  MONITOR: "monitor",
  REQUEST_DOCUMENTS: "request_documents",
  OPEN_INVESTIGATION: "open_investigation",
};

const RECOMMENDATION_NARRATIVE: Record<ScenarioResult["recommendation"], string> = {
  no_action: "المدخلات المُحاكاة لا تُظهر مؤشرات احتيال جوهرية.",
  monitor: "المدخلات المُحاكاة تُنتج مخاطر تستدعي المتابعة والمراقبة.",
  request_documents: "المدخلات المُحاكاة تُنتج مخاطر مرتفعة؛ يُنصح بطلب مستندات إضافية قبل الصرف.",
  open_investigation: "المدخلات المُحاكاة تُنتج درجة مخاطر حرِجة تستدعي فتح تحقيق كامل.",
};

export function mapScenarioResult(w: WireScenarioResult): ScenarioResult {
  const recommendation = RECOMMENDATION[w.recommendation] ?? "monitor";
  return {
    runId: w.runId,
    riskScore: mapRiskAssessment(w.riskAssessment),
    narrative: RECOMMENDATION_NARRATIVE[recommendation],
    recommendation,
    promotedFindingId: w.promotedFindingId,
  };
}

/** Rich UI form → backend `RiskInputs` command payload. */
export function toRiskInputs(inputs: ScenarioInputs): RiskInputs {
  const sev = (inputs.alertSeverity.toUpperCase() as RiskInputs["highestAlertSeverity"]);
  return {
    priorClaimsCount: inputs.priorClaimsCount,
    priorClaimsWindowDays: inputs.priorClaimsWindowDays,
    telematicsAnomaly: inputs.telematicsAnomaly,
    highestAlertSeverity: sev,
    evidenceIntegrityFailure: inputs.evidenceIntegrity === "failed",
    repairNetworkFlagged: inputs.repairNetworkFlagged,
  };
}

/* --- Dashboard: wire → domain DashboardSummary ------------------------- */

function num(map: Record<string, number>, key: string): number {
  return Number.isFinite(map[key]) ? map[key]! : 0;
}

export function mapDashboard(w: WireDashboardSummary): DashboardSummary {
  const s = w.summary;
  const kpi = (value: number, higherIsBetter = true) => ({
    value,
    delta: 0,
    deltaWindowDays: 7,
    trend: "flat" as const,
    higherIsBetter,
  });
  const fr = w.fraudRisk as Record<string, number>;
  const bands: Severity[] = ["low", "medium", "high", "critical"];

  return {
    generatedAt: w.generatedAt ?? new Date().toISOString(),
    kpis: {
      monitoredVehicles: kpi(num(s, "monitoredVehicles")),
      activeClaims: kpi(num(s, "activeClaims")),
      openInvestigations: kpi(num(s, "openInvestigations"), false),
      criticalAlerts: kpi(num(s, "criticalAlerts"), false),
    },
    fraudRiskOverview: {
      byBand: bands.map((band) => ({
        band: band as "low" | "medium" | "high" | "critical",
        count: num(fr, band),
      })),
      trend: [],
      flaggedForReview: num(fr, "flaggedForReview"),
    },
    highRiskClaims: w.highRiskClaims.map((c) => {
      const claim = mapClaimDetail(c);
      return {
        id: claim.id,
        claimId: claim.claimId,
        status: claim.status,
        policyholderName: claim.policyholder?.name ?? "—",
        insurer: claim.insurer ?? "—",
        vehicleLabel: claim.vehicleId,
        plate: claim.plate ?? "—",
        incidentDate: claim.incidentDate ?? claim.fraudRisk.computedAt,
        claimAmount: claim.claimAmount,
        riskValue: claim.fraudRisk.value,
        riskBand: claim.fraudRisk.band,
        assignedInvestigatorName: claim.assignedInvestigator?.name,
        linkedCaseId: claim.linkedCaseId,
      };
    }),
    latestAlerts: w.criticalAlerts.map((a) => {
      const alert = mapWazuhAlert(a);
      return {
        id: alert.id,
        ruleId: alert.ruleId,
        ruleLevel: alert.ruleLevel,
        severity: alert.severity,
        ruleDescription: alert.ruleDescription,
        agent: alert.agent,
        assetLabel: alert.assetLabel,
        timestamp: alert.timestamp,
        status: alert.status,
        linkedCaseId: alert.linkedCaseId,
      };
    }),
    fraudTypeDistribution: (w.fraudDistribution as Array<{ type?: string; count?: number }>)
      .map((d) => ({
        type: (d.type ?? "no_fraud_indicators") as
          | "staged_accident" | "exaggerated_damage" | "phantom_vehicle" | "prior_damage"
          | "identity_misrepresentation" | "repair_inflation" | "jump_in" | "no_fraud_indicators",
        count: d.count ?? 0,
      })),
    recentActivity: [],
  };
}

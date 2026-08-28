import type {
  AuditLogEntry,
  ChainOfCustodyEntry,
  Claim,
  DashboardSummary,
  Entity,
  EntityGraph,
  Evidence,
  Finding,
  Investigation,
  ListParams,
  Note,
  Paginated,
  Scenario,
  ScenarioInputs,
  ScenarioResult,
  TelematicsSample,
  TimelineEvent,
  User,
  Vehicle,
  WazuhAlert,
} from "@/domain";
import type {
  AccidentListItem,
  ClaimListItem,
  EvidenceListItem,
  InvestigationListItem,
  VehicleListItem,
  WazuhAlertListItem,
} from "@/domain";

import { facetFilter, latency, notFound, paginate, sortRows, textFilter } from "./lib";
import { CURRENT_USER, MOCK_USERS, userRef } from "./data/users";
import { MOCK_TELEMATICS, MOCK_VEHICLES } from "./data/vehicles";
import { MOCK_ACCIDENTS } from "./data/accidents";
import { MOCK_CLAIMS, toClaimListItem } from "./data/claims";
import { MOCK_EVIDENCE, toEvidenceListItem } from "./data/evidence";
import { MOCK_ALERTS, MOCK_ALERT_BREAKDOWN } from "./data/alerts";
import { MOCK_ENTITIES, MOCK_ENTITY_GRAPH } from "./data/entities";
import {
  MOCK_ACTIVITY,
  MOCK_AUDIT,
  MOCK_NOTES,
  MOCK_TIMELINE,
} from "./data/activity";
import {
  MOCK_FINDINGS,
  MOCK_INVESTIGATIONS,
  MOCK_TASKS,
  toInvestigationListItem,
} from "./data/investigations";
import { buildDashboardSummary } from "./data/dashboard";
import { computeScenario, MOCK_SCENARIOS } from "./data/scenarios";
import { MOCK_REPORTS, type MockReport } from "./data/reports";
import { CASE_TRANSITIONS } from "@/lib/constants/status";

async function ok<T>(value: T): Promise<T> {
  await latency();
  return value;
}

function alertToListItem(a: WazuhAlert): WazuhAlertListItem {
  return {
    id: a.id,
    ruleId: a.ruleId,
    ruleLevel: a.ruleLevel,
    severity: a.severity,
    ruleDescription: a.ruleDescription,
    agent: a.agent,
    assetLabel: a.assetLabel,
    timestamp: a.timestamp,
    status: a.status,
    linkedCaseId: a.linkedCaseId,
  };
}

/* --- Dashboard -------------------------------------------------------- */
export const getDashboard = (): Promise<DashboardSummary> => ok(buildDashboardSummary());

export const getNavCounts = () =>
  ok({
    openInvestigations: MOCK_INVESTIGATIONS.filter((i) => i.status !== "closed").length,
    criticalAlerts: MOCK_ALERTS.filter((a) => a.severity === "critical" && a.status !== "closed")
      .length,
    claimsForReview: MOCK_CLAIMS.filter((c) => c.status === "under_review").length,
  });

/* --- Claims --------------------------------------------------------- */
export function listClaims(params?: ListParams): Promise<Paginated<ClaimListItem>> {
  let rows = MOCK_CLAIMS.map(toClaimListItem);
  rows = textFilter(rows, params?.q, ["claimId", "policyholderName", "plate", "vehicleLabel"]);
  rows = facetFilter(rows, params?.filters, {
    status: (r) => r.status,
    riskBand: (r) => r.riskBand,
    insurer: (r) => r.insurer,
  });
  rows = sortRows(rows, params, "incidentDate");
  return ok(paginate(rows, params));
}

export function getClaim(id: string): Promise<Claim> {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  return claim ? ok(claim) : Promise.reject(notFound("claim", id));
}

export const getClaimTimeline = (id: string): Promise<TimelineEvent[]> => {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  const caseId = claim?.linkedCaseId ?? "";
  return ok(MOCK_TIMELINE[caseId] ?? []);
};

export const getClaimEvidence = (id: string): Promise<EvidenceListItem[]> => {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  return ok(
    MOCK_EVIDENCE.filter((e) => e.claimId === claim?.id).map(toEvidenceListItem),
  );
};

export const getClaimAlerts = (id: string): Promise<WazuhAlertListItem[]> => {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  const caseId = claim?.linkedCaseId;
  return ok(
    MOCK_ALERTS.filter(
      (a) => a.linkedCaseId === caseId || a.assetId === claim?.vehicleId,
    ).map(alertToListItem),
  );
};

export const getClaimEntities = (id: string): Promise<Entity[]> => {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  return ok(MOCK_ENTITIES.filter((e) => e.linkedClaimIds.includes(claim?.id ?? "")));
};

export const getClaimNotes = (id: string): Promise<Note[]> => {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  return ok(MOCK_NOTES[claim?.linkedCaseId ?? ""] ?? []);
};

export const getClaimAudit = (id: string): Promise<AuditLogEntry[]> => {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  return ok(MOCK_AUDIT[claim?.linkedCaseId ?? ""] ?? []);
};

/* --- Investigations ------------------------------------------------- */
export function listInvestigations(
  params?: ListParams,
): Promise<Paginated<InvestigationListItem>> {
  let rows = MOCK_INVESTIGATIONS.map(toInvestigationListItem);
  rows = textFilter(rows, params?.q, ["caseId", "title", "leadInvestigatorName"]);
  rows = facetFilter(rows, params?.filters, {
    status: (r) => r.status,
    priority: (r) => r.priority,
  });
  rows = sortRows(rows, params, "updatedAt");
  return ok(paginate(rows, params));
}

export function getInvestigation(id: string): Promise<Investigation> {
  const inv = MOCK_INVESTIGATIONS.find((i) => i.id === id || i.caseId === id);
  return inv ? ok(inv) : Promise.reject(notFound("investigation", id));
}

const invId = (id: string) =>
  MOCK_INVESTIGATIONS.find((i) => i.id === id || i.caseId === id)?.id ?? id;

export const getInvestigationFindings = (id: string): Promise<Finding[]> =>
  ok(MOCK_FINDINGS[invId(id)] ?? []);
export const getInvestigationTasks = (id: string) => ok(MOCK_TASKS[invId(id)] ?? []);
export const getInvestigationTimeline = (id: string): Promise<TimelineEvent[]> =>
  ok(MOCK_TIMELINE[invId(id)] ?? []);
export const getInvestigationAudit = (id: string): Promise<AuditLogEntry[]> =>
  ok(MOCK_AUDIT[invId(id)] ?? []);
export const getInvestigationNotes = (id: string): Promise<Note[]> =>
  ok(MOCK_NOTES[invId(id)] ?? []);

export const getInvestigationEntities = (id: string): Promise<Entity[]> => {
  const key = invId(id);
  return ok(MOCK_ENTITIES.filter((e) => e.linkedCaseIds.includes(key)));
};
export const getInvestigationEvidence = (id: string): Promise<EvidenceListItem[]> => {
  const key = invId(id);
  return ok(MOCK_EVIDENCE.filter((e) => e.caseId === key).map(toEvidenceListItem));
};
export const getInvestigationAlerts = (id: string): Promise<WazuhAlertListItem[]> => {
  const key = invId(id);
  return ok(MOCK_ALERTS.filter((a) => a.linkedCaseId === key).map(alertToListItem));
};

/* --- Investigation & claim mutations (in-memory) ------------------- */

function requireInvestigation(id: string): Investigation {
  const inv = MOCK_INVESTIGATIONS.find((i) => i.id === id || i.caseId === id);
  if (!inv) throw notFound("investigation", id);
  return inv;
}

function appendAudit(caseId: string, entry: Omit<AuditLogEntry, "id" | "at">) {
  (MOCK_AUDIT[caseId] ??= []).unshift({
    id: `aud-${Date.now()}`,
    at: new Date().toISOString(),
    ...entry,
  });
}

function appendTimeline(caseId: string, ev: Omit<TimelineEvent, "id">) {
  (MOCK_TIMELINE[caseId] ??= []).unshift({ id: `tle-${Date.now()}`, ...ev });
}

export function transitionInvestigation(
  id: string,
  input: { toStatus: string; reason: string; disposition?: string },
): Promise<Investigation> {
  const inv = requireInvestigation(id);
  const to = input.toStatus.toLowerCase() as Investigation["status"];
  if (!CASE_TRANSITIONS[inv.status].includes(to)) {
    throw Object.assign(new Error(`انتقال غير صالح من ${inv.status} إلى ${to}`), {
      status: 409,
      code: "invalid_transition",
    });
  }
  if (to === "closed" && !input.disposition) {
    throw Object.assign(new Error("إغلاق القضية يتطلب تحديد نتيجة"), {
      status: 422,
      code: "disposition_required",
    });
  }
  inv.status = to;
  inv.updatedAt = new Date().toISOString();
  inv.version = (inv.version ?? 1) + 1;
  if (to === "closed") {
    inv.closedAt = inv.updatedAt;
    inv.disposition = input.disposition!.toLowerCase() as Investigation["disposition"];
  }
  appendAudit(inv.id, {
    actor: CURRENT_USER,
    action: "investigation.transition",
    targetType: "case",
    targetId: inv.id,
    targetLabel: inv.caseId,
    changes: [{ field: "status", before: null, after: to }],
  });
  appendTimeline(inv.id, {
    sourceId: "case",
    sourceLabel: "إجراءات التحقيق",
    at: inv.updatedAt,
    title: `تغيير حالة القضية إلى «${to}»`,
    category: "investigator_action",
    description: input.reason,
    fields: { to_status: to, ...(input.disposition ? { disposition: input.disposition } : {}) },
    linkedEntityIds: [],
    linkedEvidenceIds: [],
    linkedAlertIds: [],
    annotations: { flagged: false, tags: ["transition"], comments: [] },
  });
  return ok(inv);
}

export function assignClaimInvestigator(id: string, investigatorId: string): Promise<Claim> {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  if (!claim) throw notFound("claim", id);
  claim.assignedInvestigator = userRef(investigatorId);
  claim.assignedInvestigatorId = investigatorId;
  claim.updatedAt = new Date().toISOString();
  return ok(claim);
}

export function generateClaimRisk(id: string): Promise<Claim["fraudRisk"]> {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  if (!claim) throw notFound("claim", id);
  claim.fraudRisk = { ...claim.fraudRisk, computedAt: new Date().toISOString() };
  return ok(claim.fraudRisk);
}

export function openClaimInvestigation(
  id: string,
  input: { title: string; priority: string; ownerId: string },
): Promise<Investigation> {
  const claim = MOCK_CLAIMS.find((c) => c.id === id || c.claimId === id);
  if (!claim) throw notFound("claim", id);
  if (claim.linkedCaseId) {
    throw Object.assign(new Error("للمطالبة تحقيق نشط بالفعل"), { status: 409, code: "conflict" });
  }
  const seq = MOCK_INVESTIGATIONS.length + 200;
  const now = new Date().toISOString();
  const inv: Investigation = {
    id: `inv-${seq}`,
    caseId: `CASE-2026-0${seq}`,
    title: input.title,
    status: "new",
    priority: input.priority.toLowerCase() as Investigation["priority"],
    leadInvestigator: userRef(input.ownerId),
    analysts: [],
    ownerId: input.ownerId,
    memberIds: [input.ownerId],
    linkedClaimId: claim.id,
    linkedVehicleId: claim.vehicleId,
    linkedEvidenceIds: [],
    linkedAlertIds: [],
    linkedEntityIds: [],
    findingCount: 0,
    evidenceCount: 0,
    alertCount: 0,
    openTaskCount: 0,
    version: 1,
    openedAt: now,
    updatedAt: now,
  };
  MOCK_INVESTIGATIONS.unshift(inv);
  claim.linkedCaseId = inv.id;
  appendAudit(inv.id, {
    actor: CURRENT_USER,
    action: "investigation.create",
    targetType: "case",
    targetId: inv.id,
    targetLabel: inv.caseId,
    changes: [],
  });
  return ok(inv);
}

export function addInvestigationMember(id: string, userId: string): Promise<void> {
  const inv = requireInvestigation(id);
  inv.memberIds ??= [];
  if (!inv.memberIds.includes(userId)) inv.memberIds.push(userId);
  const ref = userRef(userId);
  if (!inv.analysts.some((a) => a.id === userId)) inv.analysts.push(ref);
  appendAudit(inv.id, {
    actor: CURRENT_USER,
    action: "investigation.member.add",
    targetType: "case",
    targetId: inv.id,
    targetLabel: inv.caseId,
    changes: [{ field: "memberIds", before: null, after: userId }],
  });
  return ok(undefined);
}

export function addFinding(
  id: string,
  input: { title: string; description: string; severity: string; confidence: string },
): Promise<Finding> {
  const inv = requireInvestigation(id);
  const finding: Finding = {
    id: `fnd-${Date.now()}`,
    caseId: inv.id,
    title: input.title,
    description: input.description,
    severity: input.severity.toLowerCase() as Finding["severity"],
    confidence: input.confidence.toLowerCase() as Finding["confidence"],
    simulated: false,
    author: CURRENT_USER,
    createdAt: new Date().toISOString(),
    supportingEvidenceIds: [],
    supportingAlertIds: [],
    tags: [],
  };
  (MOCK_FINDINGS[inv.id] ??= []).unshift(finding);
  inv.findingCount += 1;
  inv.updatedAt = finding.createdAt;
  appendTimeline(inv.id, {
    sourceId: "case",
    sourceLabel: "إجراءات التحقيق",
    at: finding.createdAt,
    title: `استنتاج جديد: ${finding.title}`,
    category: "investigator_action",
    fields: { severity: finding.severity },
    linkedEntityIds: [],
    linkedEvidenceIds: [],
    linkedAlertIds: [],
    annotations: { flagged: false, tags: ["finding"], comments: [] },
  });
  return ok(finding);
}

export function addNote(id: string, body: string, pinned: boolean): Promise<Note> {
  const inv = requireInvestigation(id);
  const note: Note = {
    id: `note-${Date.now()}`,
    parentType: "case",
    parentId: inv.id,
    author: CURRENT_USER,
    body,
    pinned,
    createdAt: new Date().toISOString(),
  };
  (MOCK_NOTES[inv.id] ??= []).unshift(note);
  return ok(note);
}

export function linkAlertToInvestigation(id: string, alertId: string): Promise<void> {
  const inv = requireInvestigation(id);
  const alert = MOCK_ALERTS.find((a) => a.id === alertId);
  if (!alert) throw notFound("alert", alertId);
  alert.linkedCaseId = inv.id;
  alert.status = "in_investigation";
  if (!inv.linkedAlertIds.includes(alertId)) inv.linkedAlertIds.push(alertId);
  inv.alertCount = (inv.alertCount ?? 0) + 1;
  appendTimeline(inv.id, {
    sourceId: "wazuh",
    sourceLabel: "Wazuh",
    at: new Date().toISOString(),
    title: `ربط تنبيه Wazuh (Rule ${alert.ruleId})`,
    category: "security_alert",
    fields: { rule_id: alert.ruleId, rule_level: String(alert.ruleLevel) },
    linkedEntityIds: [],
    linkedEvidenceIds: [],
    linkedAlertIds: [alertId],
    annotations: { flagged: false, tags: ["alert-link"], comments: [] },
  });
  return ok(undefined);
}

export function uploadEvidence(
  id: string,
  file: File,
  meta: { source: string; acquisitionTimestamp: string; classification?: string },
): Promise<Evidence> {
  const inv = requireInvestigation(id);
  const seq = MOCK_EVIDENCE.length + 1;
  const now = new Date().toISOString();
  const hex = () =>
    Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  const evidence: Evidence = {
    id: `evd-${Date.now()}`,
    evidenceId: `EVD-2026-05${String(seq).padStart(3, "0")}`,
    caseId: inv.id,
    investigationId: inv.id,
    claimId: inv.linkedClaimId,
    filename: file.name,
    sha256: hex(),
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
    source: (meta.source.toLowerCase() as Evidence["source"]) || "document_upload",
    acquiredBy: CURRENT_USER,
    acquiredAt: meta.acquisitionTimestamp || now,
    integrityStatus: "verified",
    classification: (meta.classification?.toLowerCase() as Evidence["classification"]) ?? "restricted",
    lastVerifiedAt: now,
    sealed: false,
    chainOfCustody: [
      {
        id: `coc-${Date.now()}-1`,
        at: now,
        actor: CURRENT_USER,
        action: "acquired",
        note: "رفع عبر مساحة عمل التحقيق",
      },
      {
        id: `coc-${Date.now()}-2`,
        at: now,
        actor: CURRENT_USER,
        action: "hashed",
        hashAtCheckpoint: "",
      },
    ],
    tags: [],
    createdAt: now,
  };
  evidence.chainOfCustody[1]!.hashAtCheckpoint = evidence.sha256;
  MOCK_EVIDENCE.unshift(evidence);
  inv.evidenceCount = (inv.evidenceCount ?? 0) + 1;
  if (!inv.linkedEvidenceIds.includes(evidence.id)) inv.linkedEvidenceIds.push(evidence.id);
  appendTimeline(inv.id, {
    sourceId: "evidence",
    sourceLabel: "الأدلة",
    at: now,
    title: `دليل جديد: ${evidence.filename}`,
    category: "evidence",
    fields: { evidence_id: evidence.evidenceId, sha256: evidence.sha256 },
    linkedEntityIds: [],
    linkedEvidenceIds: [evidence.id],
    linkedAlertIds: [],
    annotations: { flagged: false, tags: ["evidence"], comments: [] },
  });
  return ok(evidence);
}

export function verifyEvidence(id: string): Promise<Evidence> {
  const e = MOCK_EVIDENCE.find((x) => x.id === id || x.evidenceId === id);
  if (!e) throw notFound("evidence", id);
  const now = new Date().toISOString();
  const failed = e.integrityStatus === "failed";
  e.lastVerifiedAt = now;
  e.chainOfCustody.push({
    id: `coc-${Date.now()}`,
    at: now,
    actor: CURRENT_USER,
    action: failed ? "integrity_check_failed" : "verified",
    hashAtCheckpoint: failed ? "0".repeat(64) : e.sha256,
    note: failed ? "إعادة التحقق: البصمة غير مطابقة" : "إعادة التحقق: البصمة مطابقة",
  });
  return ok(e);
}

/* --- Vehicles ------------------------------------------------------- */
export function listVehicles(params?: ListParams): Promise<Paginated<VehicleListItem>> {
  let rows: VehicleListItem[] = MOCK_VEHICLES.map((v) => ({
    id: v.id,
    vin: v.vin,
    plate: v.plate,
    make: v.make,
    model: v.model,
    year: v.year,
    ownerName: v.ownerName,
    monitoringStatus: v.monitoringStatus,
    riskFlags: v.riskFlags,
    openClaimCount: v.openClaimCount,
    lastTelemetryAt: v.lastTelemetryAt,
  }));
  rows = textFilter(rows, params?.q, ["vin", "plate", "ownerName", "make", "model"]);
  rows = facetFilter(rows, params?.filters, {
    monitoringStatus: (r) => r.monitoringStatus,
  });
  rows = sortRows(rows, params, "lastTelemetryAt");
  return ok(paginate(rows, params));
}

export function getVehicle(id: string): Promise<Vehicle> {
  const v = MOCK_VEHICLES.find((x) => x.id === id || x.vin === id);
  return v ? ok(v) : Promise.reject(notFound("vehicle", id));
}

export const getVehicleTelematics = (id: string): Promise<TelematicsSample[]> =>
  ok(MOCK_TELEMATICS[id] ?? []);

/* --- Accidents ----------------------------------------------------- */
export function listAccidents(params?: ListParams): Promise<Paginated<AccidentListItem>> {
  let rows: AccidentListItem[] = MOCK_ACCIDENTS.map((a) => ({
    id: a.id,
    reference: a.reference,
    vehicleId: a.vehicleId,
    type: a.type,
    status: a.status,
    severity: a.severity,
    occurredAt: a.occurredAt,
    location: a.location,
    thirdPartyInvolved: a.thirdPartyInvolved,
    telematicsCorroborated: a.telematicsCorroborated,
    claimId: a.claimId,
  }));
  rows = textFilter(rows, params?.q, ["reference"]);
  rows = facetFilter(rows, params?.filters, {
    type: (r) => r.type,
    status: (r) => r.status,
    severity: (r) => r.severity,
  });
  rows = sortRows(rows, params, "occurredAt");
  return ok(paginate(rows, params));
}

export function getAccident(id: string) {
  const a = MOCK_ACCIDENTS.find((x) => x.id === id || x.reference === id);
  return a ? ok(a) : Promise.reject(notFound("accident", id));
}

/* --- Alerts -------------------------------------------------------- */
export function listAlerts(params?: ListParams): Promise<Paginated<WazuhAlertListItem>> {
  let rows = MOCK_ALERTS.map(
    (a): WazuhAlertListItem => ({
      id: a.id,
      ruleId: a.ruleId,
      ruleLevel: a.ruleLevel,
      severity: a.severity,
      ruleDescription: a.ruleDescription,
      agent: a.agent,
      assetLabel: a.assetLabel,
      timestamp: a.timestamp,
      status: a.status,
      linkedCaseId: a.linkedCaseId,
    }),
  );
  rows = textFilter(rows, params?.q, ["ruleId", "ruleDescription", "assetLabel"]);
  rows = facetFilter(rows, params?.filters, {
    severity: (r) => r.severity,
    status: (r) => r.status,
    agent: (r) => r.agent.name,
  });
  rows = sortRows(rows, params, "timestamp");
  return ok(paginate(rows, params));
}

export function getAlert(id: string): Promise<WazuhAlert> {
  const a = MOCK_ALERTS.find((x) => x.id === id);
  return a ? ok(a) : Promise.reject(notFound("alert", id));
}

export const getAlertBreakdown = () => ok(MOCK_ALERT_BREAKDOWN);

/* --- Evidence ---------------------------------------------------- */
export function listEvidence(params?: ListParams): Promise<Paginated<EvidenceListItem>> {
  let rows = MOCK_EVIDENCE.map(toEvidenceListItem);
  rows = textFilter(rows, params?.q, ["evidenceId", "filename", "sha256"]);
  rows = facetFilter(rows, params?.filters, {
    source: (r) => r.source,
    integrityStatus: (r) => r.integrityStatus,
  });
  rows = sortRows(rows, params, "acquiredAt");
  return ok(paginate(rows, params));
}

export function getEvidence(id: string): Promise<Evidence> {
  const e = MOCK_EVIDENCE.find((x) => x.id === id || x.evidenceId === id);
  return e ? ok(e) : Promise.reject(notFound("evidence", id));
}

export const getEvidenceCustody = (id: string): Promise<ChainOfCustodyEntry[]> => {
  const e = MOCK_EVIDENCE.find((x) => x.id === id || x.evidenceId === id);
  return ok(e?.chainOfCustody ?? []);
};

/* --- Entities -------------------------------------------------- */
export function listEntities(params?: ListParams): Promise<Paginated<Entity>> {
  let rows = [...MOCK_ENTITIES];
  rows = textFilter(rows, params?.q, ["label", "identifier"]);
  rows = facetFilter(rows, params?.filters, { type: (r) => r.type });
  return ok(paginate(rows, params));
}

export function getEntity(id: string): Promise<Entity> {
  const e = MOCK_ENTITIES.find((x) => x.id === id);
  return e ? ok(e) : Promise.reject(notFound("entity", id));
}

export const getEntityGraph = (_scope: string): Promise<EntityGraph> =>
  ok(MOCK_ENTITY_GRAPH);

/* --- Scenarios ----------------------------------------------- */
export const listScenarios = (): Promise<Scenario[]> => ok(MOCK_SCENARIOS);
export function getScenario(id: string): Promise<Scenario> {
  const s = MOCK_SCENARIOS.find((x) => x.id === id);
  return s ? ok(s) : Promise.reject(notFound("scenario", id));
}
export const runScenario = (inputs: ScenarioInputs): Promise<ScenarioResult> =>
  ok(computeScenario(inputs));

/* --- Users -------------------------------------------------- */
export function listUsers(params?: ListParams): Promise<Paginated<User>> {
  let rows = [...MOCK_USERS];
  rows = textFilter(rows, params?.q, ["name", "email", "team"]);
  rows = facetFilter(rows, params?.filters, { role: (r) => r.role });
  return ok(paginate(rows, params));
}
export const getMe = (): Promise<User> => ok(CURRENT_USER);

const ROLE_FROM_WIRE: Record<string, User["role"]> = {
  ADMIN: "admin",
  INVESTIGATION_MANAGER: "supervisor",
  FORENSIC_ANALYST: "analyst",
  FRAUD_ANALYST: "investigator",
  SOC_ANALYST: "soc_analyst",
  VIEWER: "auditor",
};

export function assignUserRole(userId: string, role: string): Promise<void> {
  const user = MOCK_USERS.find((u) => u.id === userId);
  if (!user) throw notFound("user", userId);
  user.role = ROLE_FROM_WIRE[role.toUpperCase()] ?? user.role;
  return ok(undefined);
}

/* --- Reports ----------------------------------------------- */
export interface ReportListItem {
  id: string;
  title: string;
  investigationId: string;
  type: string;
  status: string;
  generatedBy: string;
  generatedAt: string;
}

export function listReports(params?: ListParams): Promise<ReportListItem[]> {
  let rows: MockReport[] = [...MOCK_REPORTS];
  rows = textFilter(rows, params?.q, ["title", "caseRef", "generatedBy"]);
  rows = facetFilter(rows, params?.filters, {
    type: (r) => r.type,
    status: (r) => r.status,
  });
  rows = sortRows(rows, params, "generatedAt");
  return ok(
    rows.map((r) => ({
      id: r.id,
      title: r.title,
      investigationId: r.investigationId,
      type: r.type,
      status: r.status,
      generatedBy: r.generatedBy,
      generatedAt: r.generatedAt,
    })),
  );
}

/* --- Recent activity (dashboard + shell) -------------------- */
export const listActivity = () => ok(MOCK_ACTIVITY);

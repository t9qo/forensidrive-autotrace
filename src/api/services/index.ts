/**
 * Service layer — the single seam between the UI and the data source.
 *
 *   mock  → src/mocks/handlers (rich fixtures; the working mode today)
 *   live  → fetch AutoTrace `/api/*` → parse/coerce → map to src/domain
 *
 * Hooks (src/api/hooks) call these; components never import handlers, `http`,
 * or mappers directly. Flipping NEXT_PUBLIC_DATA_SOURCE=live needs no component
 * or hook change.
 *
 * Where the live contract has no endpoint yet (see docs/frontend-architecture.md
 * · "live contract gaps"), the live branch degrades gracefully (empty result)
 * or throws `not_in_live_contract` — never silently returns mock data.
 */
import type { z } from "zod";
import type {
  Accident,
  AccidentListItem,
  ActivityEvent,
  AlertSeverityBreakdown,
  AuditLogEntry,
  CaseTask,
  ChainOfCustodyEntry,
  Claim,
  ClaimListItem,
  DashboardSummary,
  Entity,
  EntityGraph,
  Evidence,
  EvidenceListItem,
  Finding,
  Investigation,
  InvestigationListItem,
  ListParams,
  Note,
  Paginated,
  RiskScore,
  Scenario,
  ScenarioInputs,
  ScenarioResult,
  TelematicsSample,
  TimelineEvent,
  User,
  Vehicle,
  VehicleListItem,
  WazuhAlert,
  WazuhAlertListItem,
} from "@/domain";
import { ForensiApiError, http } from "../client";
import { isMock } from "../data-source";
import * as mock from "@/mocks/handlers";
import * as wire from "../wire";
import * as map from "../mappers";
import { riskBandFromScore } from "@/lib/constants/risk";

interface NavCounts {
  openInvestigations: number;
  criticalAlerts: number;
  claimsForReview: number;
}

interface HealthStatus {
  status: string;
  database?: string;
  wazuh?: string;
  checkedAt?: string;
}

/** fetch → runtime-validate against the wire schema → typed output. */
function parseWith<S extends z.ZodTypeAny>(schema: S, p: Promise<unknown>): Promise<z.infer<S>> {
  return p.then((r) => schema.parse(r) as z.infer<S>);
}

function notInLiveContract(name: string): never {
  throw new ForensiApiError({
    status: 501,
    code: "not_in_live_contract",
    message: `"${name}" ليس متاحاً في عقد الـ API الحالي — استخدم وضع المحاكاة أو انتظر إصدار الواجهة الخلفية.`,
  });
}

const emptyPage = <T>(): Paginated<T> => ({
  items: [],
  page: 1,
  pageSize: 25,
  total: 0,
  totalPages: 0,
});

interface WirePage {
  items: unknown[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

function pageOf<W, T>(p: WirePage, mapItem: (w: W) => T): Paginated<T> {
  return {
    page: p.page,
    pageSize: p.pageSize,
    total: p.total,
    totalPages: p.totalPages,
    items: (p.items as W[]).map(mapItem),
  };
}

function pageFromUnknown<T>(
  payload: unknown,
  params: ListParams | undefined,
  mapItem: (w: Record<string, unknown>) => T,
): Paginated<T> {
  const page = params?.page ?? 1;
  const pageSize = params?.pageSize ?? 25;
  const record = isRecord(payload) ? payload : {};
  const rawItems =
    Array.isArray(payload) ? payload :
    Array.isArray(record.items) ? record.items :
    Array.isArray(record.data) ? record.data :
    Array.isArray(record.results) ? record.results :
    Array.isArray(record.rows) ? record.rows :
    [];
  const items = rawItems.filter(isRecord).map(mapItem);
  const total = numberFrom(record.total, record.count, record.totalCount) ?? items.length;
  return {
    items,
    page: numberFrom(record.page) ?? page,
    pageSize: numberFrom(record.pageSize, record.page_size, record.limit) ?? pageSize,
    total,
    totalPages: numberFrom(record.totalPages, record.total_pages) ?? Math.ceil(total / Math.max(pageSize, 1)),
  };
}

function listFromUnknown(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload.filter(isRecord);
  if (!isRecord(payload)) return [];
  for (const key of ["items", "data", "results", "rows", "logs"]) {
    const value = payload[key];
    if (Array.isArray(value)) return value.filter(isRecord);
  }
  return [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function numberFrom(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "") {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

function boolFrom(...values: unknown[]): boolean | undefined {
  for (const value of values) {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      const normalized = value.toLowerCase();
      if (["true", "yes", "1"].includes(normalized)) return true;
      if (["false", "no", "0"].includes(normalized)) return false;
    }
  }
  return undefined;
}

function arr(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function nowIso(): string {
  return new Date().toISOString();
}

function stableId(o: Record<string, unknown>, prefix: string): string {
  return str(o, "id", `${prefix}Id`, `${prefix}_id`, "uuid") ?? `${prefix}-${crypto.randomUUID()}`;
}

function moneyFrom(o: Record<string, unknown>, ...keys: string[]): { value: number; currency: string } {
  const nested = keys.map((key) => o[key]).find(isRecord);
  if (nested) {
    return {
      value: numberFrom(nested.value, nested.amount) ?? 0,
      currency: str(nested, "currency") ?? "SAR",
    };
  }
  return {
    value: numberFrom(...keys.map((key) => o[key]), o.claim_amount, o.amount) ?? 0,
    currency: str(o, "currency", "claimCurrency") ?? "SAR",
  };
}

function riskFrom(o: Record<string, unknown>): RiskScore {
  const nested = isRecord(o.riskAssessment) ? o.riskAssessment : isRecord(o.risk) ? o.risk : o;
  const value = Math.max(0, Math.min(100, Math.round(numberFrom(
    nested.score,
    nested.riskScore,
    nested.risk_score,
    o.riskValue,
    o.risk_value,
  ) ?? 0)));
  return {
    id: str(nested, "id"),
    value,
    band: riskBandFromScore(value),
    baseline: numberFrom(nested.baseline) ?? 0,
    rawTotal: numberFrom(nested.rawTotal, nested.raw_total) ?? value,
    modelVersion: str(nested, "modelOrRuleVersion", "model_version", "modelVersion") ?? "autotrace",
    computedAt: str(nested, "generatedAt", "computedAt", "updatedAt", "createdAt") ?? nowIso(),
    provenance: "operational",
    simulated: false,
    factors: [],
  };
}

/* --- Health ---------------------------------------------------------- */

export const healthService = {
  get: (): Promise<HealthStatus> =>
    isMock()
      ? Promise.resolve({ status: "ok", database: "mock", checkedAt: nowIso() })
      : http.get<unknown>("/api/health").then((payload) => {
          const o = isRecord(payload) ? payload : {};
          return {
            status: str(o, "status", "health") ?? "unknown",
            database: str(o, "database", "db", "postgres"),
            wazuh: str(o, "wazuh", "security"),
            checkedAt: str(o, "checkedAt", "checked_at", "timestamp") ?? nowIso(),
          };
        }),
};

/* --- Auth ------------------------------------------------------------ */

export const authService = {
  login: (email: string, password: string, tenantId?: string) =>
    parseWith(
      wire.WireLogin,
      http.post("/auth/login", { email, password, ...(tenantId ? { tenantId } : {}) }),
    ),
  logout: () => http.post<void>("/auth/logout"),
  me: () => http.get<Record<string, unknown>>("/auth/me"),
};

/* --- Dashboard ---------------------------------------------------- */

export const dashboardService = {
  summary: (): Promise<DashboardSummary> =>
    isMock()
      ? mock.getDashboard()
      : http.get<unknown>("/api/dashboard/summary").then(mapAutoTraceDashboard),
  navCounts: async (): Promise<NavCounts> => {
    if (isMock()) return mock.getNavCounts();
    const [summary, breakdown] = await Promise.all([
      dashboardService.summary().catch(() => null),
      alertsService.breakdown().catch(() => null),
    ]);
    return {
      openInvestigations: summary?.kpis.openInvestigations.value ?? 0,
      criticalAlerts: summary?.kpis.criticalAlerts.value ?? breakdown?.critical ?? 0,
      claimsForReview: summary?.kpis.activeClaims.value ?? 0,
    };
  },
  recentActivity: (): Promise<ActivityEvent[]> =>
    isMock() ? mock.listActivity() : Promise.resolve([]),
};

/* --- Claims ----------------------------------------------------- */

export const claimsService = {
  list: (params?: ListParams): Promise<Paginated<ClaimListItem>> =>
    isMock()
      ? mock.listClaims(params)
      : http.get<unknown>("/api/claims", { params }).then((payload) =>
          pageFromUnknown(payload, params, autoTraceClaimListItem),
        ),
  get: (id: string): Promise<Claim> =>
    isMock()
      ? mock.getClaim(id)
      : http.get<unknown>(`/api/claims/${encodeURIComponent(id)}`).then((payload) =>
          autoTraceClaim(isRecord(payload) ? payload : {}),
        ),
  risk: (id: string): Promise<RiskScore> =>
    isMock()
      ? mock.getClaim(id).then((c) => c.fraudRisk)
      : parseWith(wire.WireRiskAssessment, http.get(`/claims/${id}/risk`)).then(map.mapRiskAssessment),
  timeline: (id: string): Promise<TimelineEvent[]> =>
    isMock()
      ? mock.getClaimTimeline(id)
      : parseWith(wire.WireInvestigationTimeline, http.get(`/claims/${id}/timeline`)).then((t) =>
          t.items.map(map.mapTimelineEvent),
        ),
  evidence: async (id: string): Promise<EvidenceListItem[]> => {
    if (isMock()) return mock.getClaimEvidence(id);
    const claim = await claimsService.get(id);
    return claim.linkedCaseId ? investigationsService.evidence(claim.linkedCaseId) : [];
  },
  alerts: async (id: string): Promise<WazuhAlertListItem[]> => {
    if (isMock()) return mock.getClaimAlerts(id);
    const claim = await claimsService.get(id);
    return claim.linkedCaseId ? investigationsService.alerts(claim.linkedCaseId) : [];
  },
  entities: async (id: string): Promise<Entity[]> => {
    if (isMock()) return mock.getClaimEntities(id);
    const claim = await claimsService.get(id);
    return claim.linkedCaseId ? investigationsService.entities(claim.linkedCaseId) : [];
  },
  notes: async (id: string): Promise<Note[]> => {
    if (isMock()) return mock.getClaimNotes(id);
    const claim = await claimsService.get(id);
    return claim.linkedCaseId ? investigationsService.notes(claim.linkedCaseId) : [];
  },
  audit: async (id: string): Promise<AuditLogEntry[]> => {
    if (isMock()) return mock.getClaimAudit(id);
    return auditLogsService.forTarget(id);
  },
  generateRisk: (id: string): Promise<RiskScore> =>
    isMock()
      ? mock.generateClaimRisk(id)
      : parseWith(wire.WireRiskAssessment, http.post(`/claims/${id}/risk`)).then(map.mapRiskAssessment),
  assignInvestigator: (id: string, investigatorId: string): Promise<Claim> =>
    isMock()
      ? mock.assignClaimInvestigator(id, investigatorId)
      : parseWith(wire.WireClaimDetail, http.post(`/claims/${id}/assign`, { investigatorId })).then(
          map.mapClaimDetail,
        ),
  openInvestigation: (
    id: string,
    input: { title: string; priority: string; ownerId: string },
  ): Promise<Investigation> =>
    isMock()
      ? mock.openClaimInvestigation(id, input)
      : parseWith(
          wire.WireInvestigationDetail,
          http.post(`/claims/${id}/investigation`, {
            title: input.title,
            priority: input.priority.toUpperCase(),
            ownerId: input.ownerId,
          }),
        ).then(map.mapInvestigationDetail),
};

/* --- Investigations ------------------------------------------- */

function investigationListItem(w: wire.WireInvestigationDetail): InvestigationListItem {
  const inv = map.mapInvestigationDetail(w);
  return {
    id: inv.id,
    caseId: inv.caseId,
    title: inv.title,
    status: inv.status,
    priority: inv.priority,
    disposition: inv.disposition,
    linkedClaimId: inv.linkedClaimId,
    findingCount: inv.findingCount,
    openTaskCount: inv.openTaskCount,
    openedAt: inv.openedAt,
    dueAt: inv.dueAt,
    updatedAt: inv.updatedAt,
    leadInvestigatorName: inv.leadInvestigator.name,
  };
}

export const investigationsService = {
  list: (params?: ListParams): Promise<Paginated<InvestigationListItem>> =>
    isMock()
      ? mock.listInvestigations(params)
      : parseWith(
          wire.wirePaginated(wire.WireInvestigationDetail),
          http.get("/investigations", { params }),
        ).then((p) => pageOf<wire.WireInvestigationDetail, InvestigationListItem>(p, investigationListItem)),
  get: (id: string): Promise<Investigation> =>
    isMock()
      ? mock.getInvestigation(id)
      : parseWith(wire.WireInvestigationDetail, http.get(`/investigations/${id}`)).then(
          map.mapInvestigationDetail,
        ),
  findings: (id: string): Promise<Finding[]> =>
    isMock() ? mock.getInvestigationFindings(id) : http.get<Finding[]>(`/investigations/${id}/findings`).catch(() => []),
  tasks: (id: string): Promise<CaseTask[]> =>
    isMock() ? mock.getInvestigationTasks(id) : Promise.resolve([]),
  timeline: (id: string): Promise<TimelineEvent[]> =>
    isMock()
      ? mock.getInvestigationTimeline(id)
      : parseWith(wire.WireInvestigationTimeline, http.get(`/investigations/${id}/timeline`)).then((t) =>
          t.items.map(map.mapTimelineEvent),
        ),
  audit: (id: string): Promise<AuditLogEntry[]> =>
    isMock() ? mock.getInvestigationAudit(id) : auditLogsService.forTarget(id),
  notes: (id: string): Promise<Note[]> =>
    isMock() ? mock.getInvestigationNotes(id) : http.get<Note[]>(`/investigations/${id}/notes`).catch(() => []),
  entities: (id: string): Promise<Entity[]> =>
    isMock() ? mock.getInvestigationEntities(id) : http.get<Entity[]>(`/investigations/${id}/entities`).catch(() => []),
  evidence: (id: string): Promise<EvidenceListItem[]> =>
    isMock()
      ? mock.getInvestigationEvidence(id)
      : parseWith(wire.WireEvidenceDetail.array(), http.get(`/investigations/${id}/evidence`))
          .then((list) => list.map(map.mapEvidenceDetail).map(evidenceListItem))
          .catch(() => []),
  alerts: (id: string): Promise<WazuhAlertListItem[]> =>
    isMock()
      ? mock.getInvestigationAlerts(id)
      : parseWith(wire.WireWazuhAlert.array(), http.get(`/investigations/${id}/alerts`))
          .then((list) => list.map(map.mapWazuhAlert).map(alertListItem))
          .catch(() => []),
  transition: (
    id: string,
    version: number,
    input: { toStatus: string; reason: string; disposition?: string },
  ): Promise<Investigation> =>
    isMock()
      ? mock.transitionInvestigation(id, input)
      : parseWith(
          wire.WireInvestigationDetail,
          http.post(
            `/investigations/${id}/transitions`,
            {
              toStatus: input.toStatus.toUpperCase(),
              reason: input.reason,
              ...(input.disposition ? { disposition: input.disposition.toUpperCase() } : {}),
            },
            { ifMatch: version },
          ),
        ).then(map.mapInvestigationDetail),
  addMember: (id: string, userId: string): Promise<void> =>
    isMock() ? mock.addInvestigationMember(id, userId) : http.post<void>(`/investigations/${id}/members`, { userId }),
  addFinding: (
    id: string,
    input: { title: string; description: string; severity: string; confidence: string },
  ): Promise<Finding> =>
    isMock()
      ? mock.addFinding(id, input)
      : http.post<Finding>(`/investigations/${id}/findings`, {
          title: input.title,
          description: input.description,
          severity: input.severity.toUpperCase(),
          confidence: input.confidence.toUpperCase(),
        }),
  addNote: (id: string, body: string, pinned = false): Promise<Note> =>
    isMock() ? mock.addNote(id, body, pinned) : http.post<Note>(`/investigations/${id}/notes`, { body, pinned }),
  linkAlert: (id: string, alertId: string): Promise<void> =>
    isMock() ? mock.linkAlertToInvestigation(id, alertId) : http.post<void>(`/investigations/${id}/alerts/${alertId}/link`),
  uploadEvidence: (
    id: string,
    file: File,
    meta: { source: string; acquisitionTimestamp: string; classification?: string },
  ): Promise<Evidence> => {
    if (isMock()) return mock.uploadEvidence(id, file, meta);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("source", meta.source.toUpperCase());
    fd.set("acquisitionTimestamp", meta.acquisitionTimestamp);
    if (meta.classification) fd.set("classification", meta.classification.toUpperCase());
    return parseWith(wire.WireEvidenceDetail, http.postForm(`/investigations/${id}/evidence`, fd)).then(
      map.mapEvidenceDetail,
    );
  },
};

/* --- Vehicles / Accidents (opaque list objects live) --------- */

export const vehiclesService = {
  list: (params?: ListParams): Promise<Paginated<VehicleListItem>> =>
    isMock()
      ? mock.listVehicles(params)
      : http.get<unknown>("/api/vehicles", { params }).then((payload) =>
          pageFromUnknown(payload, params, autoTraceVehicleListItem),
        ),
  get: (id: string): Promise<Vehicle> =>
    isMock()
      ? mock.getVehicle(id)
      : http.get<unknown>(`/api/vehicles/${encodeURIComponent(id)}`).then((payload) =>
          autoTraceVehicle(isRecord(payload) ? payload : {}),
        ),
  telematics: (id: string): Promise<TelematicsSample[]> =>
    isMock() ? mock.getVehicleTelematics(id) : Promise.resolve([]),
};

export const accidentsService = {
  list: (params?: ListParams): Promise<Paginated<AccidentListItem>> =>
    isMock()
      ? mock.listAccidents(params)
      : parseWith(wire.WireLoosePaginated, http.get("/accidents", { params })).then((p) =>
          pageOf<Record<string, unknown>, AccidentListItem>(p, looseAccident),
        ),
  get: (id: string): Promise<Accident> => (isMock() ? mock.getAccident(id) : notInLiveContract("accident detail")),
};

/* --- Audit Logs ------------------------------------------- */

export const auditLogsService = {
  list: (params?: ListParams): Promise<Paginated<AuditLogEntry>> =>
    isMock()
      ? Promise.resolve(emptyPage<AuditLogEntry>())
      : http.get<unknown>("/api/audit-logs", { params }).then((payload) =>
          pageFromUnknown(payload, params, autoTraceAuditLog),
        ),
  forTarget: async (targetId: string): Promise<AuditLogEntry[]> => {
    const page = await auditLogsService.list({ pageSize: 100 });
    return page.items.filter((entry) => entry.targetId === targetId || entry.targetLabel === targetId);
  },
};

/* --- Wazuh Alerts ------------------------------------------- */

export const alertsService = {
  list: (params?: ListParams): Promise<Paginated<WazuhAlertListItem>> =>
    isMock()
      ? mock.listAlerts(params)
      : auditLogsService.list(params).then((page) => ({
          ...page,
          items: page.items.map(auditLogAlertListItem).filter((item): item is WazuhAlertListItem => Boolean(item)),
          total: page.items.map(auditLogAlertListItem).filter(Boolean).length,
        })),
  get: async (id: string): Promise<WazuhAlert> => {
    if (isMock()) return mock.getAlert(id);
    const logs = await auditLogsService.list({ pageSize: 100 });
    const found = logs.items.map(auditLogAlert).find((a) => a?.id === id);
    if (!found) notInLiveContract("single alert lookup");
    return found;
  },
  breakdown: async (): Promise<AlertSeverityBreakdown> => {
    if (isMock()) return mock.getAlertBreakdown();
    const page = await auditLogsService.list({ pageSize: 100 });
    return page.items.map(auditLogAlert).filter((a): a is WazuhAlert => Boolean(a)).reduce(
      (acc, a) => {
        const sev = a.severity as keyof AlertSeverityBreakdown;
        acc[sev] += 1;
        return acc;
      },
      { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
    );
  },
};

/* --- Evidence -------------------------------------------- */

export const evidenceService = {
  list: (params?: ListParams): Promise<Paginated<EvidenceListItem>> =>
    isMock()
      ? mock.listEvidence(params)
      : http.get<unknown>("/api/evidence", { params }).then((payload) =>
          pageFromUnknown(payload, params, (row) => evidenceListItem(autoTraceEvidence(row))),
        ),
  get: (id: string): Promise<Evidence> =>
    isMock()
      ? mock.getEvidence(id)
      : http.get<unknown>(`/api/evidence/${encodeURIComponent(id)}`).then((payload) =>
          autoTraceEvidence(isRecord(payload) ? payload : {}),
        ),
  custody: async (id: string): Promise<ChainOfCustodyEntry[]> => {
    if (isMock()) return mock.getEvidenceCustody(id);
    const e = await evidenceService.get(id);
    return e.chainOfCustody;
  },
  verify: (id: string): Promise<Evidence> =>
    isMock()
      ? mock.verifyEvidence(id)
      : parseWith(wire.WireEvidenceDetail, http.post(`/evidence/${id}/verify`)).then(map.mapEvidenceDetail),
};

/* --- Entities ---------------------------------------- */

export const entitiesService = {
  list: (params?: ListParams): Promise<Paginated<Entity>> =>
    isMock() ? mock.listEntities(params) : Promise.resolve(emptyPage<Entity>()),
  get: (id: string): Promise<Entity> => (isMock() ? mock.getEntity(id) : notInLiveContract("entity detail")),
  graph: (scope: string): Promise<EntityGraph> =>
    isMock() ? mock.getEntityGraph(scope) : Promise.resolve({ nodes: [], edges: [] }),
};

/* --- Scenarios ------------------------------------- */

export const scenariosService = {
  list: (): Promise<Scenario[]> =>
    isMock() ? mock.listScenarios() : http.get<Scenario[]>("/scenarios").catch(() => []),
  get: async (id: string): Promise<Scenario> => {
    if (isMock()) return mock.getScenario(id);
    const list = await scenariosService.list();
    const found = list.find((s) => s.id === id);
    if (!found) notInLiveContract("scenario detail");
    return found;
  },
  run: (scenarioId: string, inputs: ScenarioInputs): Promise<ScenarioResult> =>
    isMock()
      ? mock.runScenario(inputs)
      : parseWith(
          wire.WireScenarioResult,
          http.post(`/scenarios/${scenarioId}/runs`, map.toRiskInputs(inputs)),
        ).then(map.mapScenarioResult),
};

/* --- Users / Reports ------------------------------ */

export const usersService = {
  list: (params?: ListParams): Promise<Paginated<User>> =>
    isMock()
      ? mock.listUsers(params)
      : parseWith(wire.WireLoosePaginated, http.get("/users", { params })).then((p) =>
          pageOf<Record<string, unknown>, User>(p, looseUser),
        ),
  me: (): Promise<User> => (isMock() ? mock.getMe() : authService.me().then(looseUser)),
  assignRole: (userId: string, role: string): Promise<void> =>
    isMock() ? mock.assignUserRole(userId, role) : http.post<void>(`/users/${userId}/roles`, { role: role.toUpperCase() }),
};

export interface ReportItem {
  id: string;
  title: string;
  investigationId?: string;
  type?: string;
  status?: string;
  generatedBy?: string;
  generatedAt?: string;
}

export const reportsService = {
  list: (params?: ListParams): Promise<ReportItem[]> =>
    isMock()
      ? mock.listReports(params)
      : http.get<Record<string, unknown>[]>("/reports", { params }).then((rows) => rows.map(looseReport)).catch(() => []),
};

/* --- loose-object coercion for opaque live payloads --------- */

function str(o: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const k of keys) {
    const v = o[k];
    if (typeof v === "string" && v) return v;
    if (typeof v === "number") return String(v);
  }
  return undefined;
}

function autoTraceVehicleListItem(o: Record<string, unknown>): VehicleListItem {
  return {
    id: stableId(o, "vehicle"),
    vin: str(o, "vin", "VIN") ?? str(o, "id") ?? "unprovided",
    plate: str(o, "plate", "plateNumber", "license_plate", "licensePlate") ?? "unprovided",
    make: str(o, "make", "manufacturer") ?? "unprovided",
    model: str(o, "model") ?? "unprovided",
    year: numberFrom(o.year, o.modelYear, o.model_year) ?? 0,
    ownerName: str(o, "ownerName", "owner_name", "owner") ?? "unprovided",
    monitoringStatus: (str(o, "monitoringStatus", "monitoring_status", "status") ?? "active") as VehicleListItem["monitoringStatus"],
    riskFlags: arr(o.riskFlags ?? o.risk_flags) as VehicleListItem["riskFlags"],
    openClaimCount: numberFrom(o.openClaimCount, o.open_claim_count, o.claimCount, o.claim_count) ?? 0,
    lastTelemetryAt: str(o, "lastTelemetryAt", "last_telemetry_at", "updatedAt", "updated_at"),
  };
}

function autoTraceVehicle(o: Record<string, unknown>): Vehicle {
  const row = autoTraceVehicleListItem(o);
  return {
    ...row,
    color: str(o, "color"),
    bodyType: str(o, "bodyType", "body_type"),
    policyId: str(o, "policyId", "policy_id"),
    insurer: str(o, "insurer"),
    telematicsDeviceId: str(o, "telematicsDeviceId", "telematics_device_id", "deviceId", "device_id"),
    registrationRegion: str(o, "registrationRegion", "registration_region", "region"),
    odometerKm: numberFrom(o.odometerKm, o.odometer_km, o.odometer),
    createdAt: str(o, "createdAt", "created_at") ?? nowIso(),
  };
}

function autoTraceClaim(o: Record<string, unknown>): Claim {
  const fraudRisk = riskFrom(o);
  const policyholderId = str(o, "policyholderId", "policyholder_id", "insuredPartyId", "insured_party_id");
  const policyholderName = str(o, "policyholderName", "policyholder_name", "insuredName", "insured_name", "customerName", "customer_name");
  const assignedInvestigatorId = str(o, "assignedInvestigatorId", "assigned_investigator_id", "investigatorId", "investigator_id");
  const assignedInvestigatorName = str(o, "assignedInvestigatorName", "assigned_investigator_name", "investigatorName", "investigator_name");
  return {
    id: stableId(o, "claim"),
    claimId: str(o, "claimId", "claim_id", "reference", "number") ?? stableId(o, "claim"),
    status: (str(o, "status")?.toLowerCase() ?? "submitted") as Claim["status"],
    policyId: str(o, "policyId", "policy_id") ?? "unprovided",
    coverageType: str(o, "coverageType", "coverage_type") as Claim["coverageType"],
    insurer: str(o, "insurer", "insuranceCompany", "insurance_company"),
    policyholder: policyholderId || policyholderName ? { id: policyholderId ?? "unprovided", name: policyholderName ?? "unprovided" } : undefined,
    vehicleId: str(o, "vehicleId", "vehicle_id", "vin") ?? "unprovided",
    vin: str(o, "vin", "VIN"),
    plate: str(o, "plate", "plateNumber", "license_plate", "licensePlate"),
    accidentId: str(o, "accidentId", "accident_id"),
    incidentDate: str(o, "incidentDate", "incident_date", "accidentDate", "accident_date", "createdAt", "created_at"),
    submittedAt: str(o, "submittedAt", "submitted_at", "createdAt", "created_at"),
    claimAmount: moneyFrom(o, "claimAmount", "claim_amount", "amount"),
    reserveAmount: isRecord(o.reserveAmount) || isRecord(o.reserve_amount) ? moneyFrom(o, "reserveAmount", "reserve_amount") : undefined,
    assignedInvestigatorId,
    assignedInvestigator: assignedInvestigatorId || assignedInvestigatorName
      ? { id: assignedInvestigatorId ?? "unprovided", name: assignedInvestigatorName ?? "unprovided", role: "investigator" }
      : undefined,
    fraudRisk,
    linkedCaseId: str(o, "linkedCaseId", "linked_case_id", "investigationId", "investigation_id"),
    slaDueAt: str(o, "slaDueAt", "sla_due_at"),
    createdAt: str(o, "createdAt", "created_at"),
    updatedAt: str(o, "updatedAt", "updated_at"),
  };
}

function autoTraceClaimListItem(o: Record<string, unknown>): ClaimListItem {
  const claim = autoTraceClaim(o);
  return {
    id: claim.id,
    claimId: claim.claimId,
    status: claim.status,
    policyholderName: claim.policyholder?.name ?? "unprovided",
    insurer: claim.insurer ?? "unprovided",
    vehicleLabel: [str(o, "vehicleMake", "vehicle_make", "make"), str(o, "vehicleModel", "vehicle_model", "model"), str(o, "vehicleYear", "vehicle_year", "year")]
      .filter(Boolean)
      .join(" ") || claim.vehicleId,
    plate: claim.plate ?? "unprovided",
    incidentDate: claim.incidentDate ?? claim.submittedAt ?? claim.fraudRisk.computedAt,
    claimAmount: claim.claimAmount,
    riskValue: claim.fraudRisk.value,
    riskBand: claim.fraudRisk.band,
    assignedInvestigatorName: claim.assignedInvestigator?.name,
    linkedCaseId: claim.linkedCaseId,
    slaDueAt: claim.slaDueAt,
  };
}

function autoTraceEvidence(o: Record<string, unknown>): Evidence {
  const acquiredById = str(o, "acquiredBy", "acquired_by", "uploadedBy", "uploaded_by", "actorId", "actor_id");
  const acquiredByName = str(o, "acquiredByName", "acquired_by_name", "uploadedByName", "uploaded_by_name", "actorName", "actor_name");
  const status = str(o, "integrityStatus", "integrity_status", "status")?.toLowerCase();
  return {
    id: stableId(o, "evidence"),
    evidenceId: str(o, "evidenceId", "evidence_id", "reference") ?? stableId(o, "evidence"),
    caseId: str(o, "caseId", "case_id", "investigationId", "investigation_id"),
    investigationId: str(o, "investigationId", "investigation_id"),
    claimId: str(o, "claimId", "claim_id"),
    filename: str(o, "filename", "originalFilename", "original_filename", "name") ?? "unprovided",
    sha256: str(o, "sha256", "sha256Hash", "sha256_hash", "hash") ?? "0".repeat(64),
    md5: str(o, "md5", "md5Hash", "md5_hash"),
    mimeType: str(o, "mimeType", "mime_type", "contentType", "content_type") ?? "application/octet-stream",
    sizeBytes: numberFrom(o.sizeBytes, o.size_bytes, o.bytes, o.size) ?? 0,
    source: (str(o, "source", "evidenceSource", "evidence_source")?.toLowerCase() ?? "document_upload") as Evidence["source"],
    acquiredBy: { id: acquiredById ?? "unprovided", name: acquiredByName ?? acquiredById ?? "unprovided", role: "analyst" },
    acquiredAt: str(o, "acquiredAt", "acquired_at", "acquisitionTimestamp", "acquisition_timestamp", "createdAt", "created_at") ?? nowIso(),
    integrityStatus: (status ?? "pending") as Evidence["integrityStatus"],
    classification: str(o, "classification")?.toLowerCase() as Evidence["classification"],
    lastVerifiedAt: str(o, "lastVerifiedAt", "last_verified_at", "verifiedAt", "verified_at"),
    storageLocation: str(o, "storageLocation", "storage_location", "path"),
    description: str(o, "description"),
    sealed: boolFrom(o.sealed) ?? status === "verified",
    chainOfCustody: [],
    tags: arr(o.tags),
    createdAt: str(o, "createdAt", "created_at"),
  };
}

function autoTraceAuditLog(o: Record<string, unknown>): AuditLogEntry {
  const actorId = str(o, "actorId", "actor_id", "userId", "user_id");
  const actorName = str(o, "actorName", "actor_name", "username", "user", "email");
  const targetType = (str(o, "targetType", "target_type", "entityType", "entity_type", "resourceType", "resource_type") ?? "case").toLowerCase();
  return {
    id: stableId(o, "audit"),
    at: str(o, "at", "timestamp", "createdAt", "created_at", "occurredAt", "occurred_at") ?? nowIso(),
    actor: { id: actorId ?? "unprovided", name: actorName ?? actorId ?? "unprovided", role: "auditor" },
    action: str(o, "action", "event", "eventType", "event_type", "message") ?? "unprovided",
    targetType: (["claim", "case", "evidence", "alert", "finding", "note", "entity", "report", "vehicle"].includes(targetType)
      ? targetType
      : "case") as AuditLogEntry["targetType"],
    targetId: str(o, "targetId", "target_id", "entityId", "entity_id", "resourceId", "resource_id", "claimId", "claim_id", "caseId", "case_id") ?? "unprovided",
    targetLabel: str(o, "targetLabel", "target_label", "entityLabel", "entity_label", "resourceLabel", "resource_label", "claimId", "claim_id", "caseId", "case_id"),
    changes: [],
    ip: str(o, "ip", "ipAddress", "ip_address", "sourceIp", "source_ip"),
    userAgent: str(o, "userAgent", "user_agent"),
  };
}

function auditLogAlert(entry: AuditLogEntry): WazuhAlert | undefined {
  const text = `${entry.action} ${entry.targetType} ${entry.targetLabel ?? ""}`.toLowerCase();
  if (!["wazuh", "fraud", "security", "alert"].some((token) => text.includes(token))) return undefined;
  const severity =
    text.includes("critical") ? "critical" :
    text.includes("high") ? "high" :
    text.includes("medium") ? "medium" :
    text.includes("low") ? "low" :
    "info";
  return {
    id: entry.id,
    ruleId: entry.targetLabel ?? entry.action,
    ruleLevel: severity === "critical" ? 15 : severity === "high" ? 12 : severity === "medium" ? 8 : severity === "low" ? 4 : 1,
    severity,
    ruleDescription: entry.action,
    ruleGroups: [],
    agent: { id: entry.actor.id, name: entry.actor.name, ip: entry.ip },
    timestamp: entry.at,
    status: "new",
    linkedCaseId: entry.targetType === "case" ? entry.targetId : undefined,
  };
}

function auditLogAlertListItem(entry: AuditLogEntry): WazuhAlertListItem | undefined {
  const alert = auditLogAlert(entry);
  return alert ? alertListItem(alert) : undefined;
}

function mapAutoTraceDashboard(payload: unknown): DashboardSummary {
  const o = isRecord(payload) ? payload : {};
  const summary = isRecord(o.summary) ? o.summary : o;
  const monitoredVehicles = numberFrom(summary.monitoredVehicles, summary.monitored_vehicles, summary.vehicles, summary.vehicle_count) ?? 0;
  const activeClaims = numberFrom(summary.activeClaims, summary.active_claims, summary.claims, summary.claim_count) ?? 0;
  const openInvestigations = numberFrom(summary.openInvestigations, summary.open_investigations, summary.investigations, summary.investigation_count) ?? 0;
  const criticalAlerts = numberFrom(summary.criticalAlerts, summary.critical_alerts, summary.alerts, summary.alert_count) ?? 0;
  const highRiskClaims = listFromUnknown(o.highRiskClaims ?? o.high_risk_claims).map(autoTraceClaimListItem);
  const latestAlerts = listFromUnknown(o.criticalAlerts ?? o.critical_alerts ?? o.latestAlerts ?? o.latest_alerts)
    .map(autoTraceAuditLog)
    .map(auditLogAlertListItem)
    .filter((item): item is WazuhAlertListItem => Boolean(item));

  return {
    generatedAt: str(o, "generatedAt", "generated_at", "timestamp") ?? nowIso(),
    kpis: {
      monitoredVehicles: { value: monitoredVehicles, delta: 0, deltaWindowDays: 7, trend: "flat", higherIsBetter: true },
      activeClaims: { value: activeClaims, delta: 0, deltaWindowDays: 7, trend: "flat", higherIsBetter: true },
      openInvestigations: { value: openInvestigations, delta: 0, deltaWindowDays: 7, trend: "flat", higherIsBetter: false },
      criticalAlerts: { value: criticalAlerts, delta: 0, deltaWindowDays: 7, trend: "flat", higherIsBetter: false },
    },
    fraudRiskOverview: {
      byBand: [
        { band: "low", count: numberFrom(summary.low, summary.lowRisk, summary.low_risk) ?? 0 },
        { band: "medium", count: numberFrom(summary.medium, summary.mediumRisk, summary.medium_risk) ?? 0 },
        { band: "high", count: numberFrom(summary.high, summary.highRisk, summary.high_risk) ?? 0 },
        { band: "critical", count: numberFrom(summary.critical, summary.criticalRisk, summary.critical_risk) ?? 0 },
      ],
      trend: [],
      flaggedForReview: numberFrom(summary.flaggedForReview, summary.flagged_for_review) ?? 0,
    },
    highRiskClaims,
    latestAlerts,
    fraudTypeDistribution: listFromUnknown(o.fraudDistribution ?? o.fraud_distribution).map((row) => ({
      type: (str(row, "type", "name") ?? "no_fraud_indicators") as DashboardSummary["fraudTypeDistribution"][number]["type"],
      count: numberFrom(row.count, row.value) ?? 0,
    })),
    recentActivity: [],
  };
}

function looseAccident(o: Record<string, unknown>): AccidentListItem {
  return {
    id: str(o, "id") ?? crypto.randomUUID(),
    reference: str(o, "reference", "accidentId") ?? "—",
    vehicleId: str(o, "vehicleId") ?? "—",
    type: (str(o, "type") ?? "other") as AccidentListItem["type"],
    status: (str(o, "status") ?? "reported") as AccidentListItem["status"],
    severity: (str(o, "severity")?.toLowerCase() ?? "low") as AccidentListItem["severity"],
    occurredAt: str(o, "occurredAt", "occurred_at") ?? new Date().toISOString(),
    location: { address: str(o, "address"), city: str(o, "city") },
    thirdPartyInvolved: Boolean(o.thirdPartyInvolved),
    telematicsCorroborated: o.telematicsCorroborated as boolean | undefined,
    claimId: str(o, "claimId"),
  };
}

function looseUser(o: Record<string, unknown>): User {
  const role = (str(o, "role", "roleName") ?? "analyst").toLowerCase();
  const roleMap: Record<string, User["role"]> = {
    admin: "admin",
    investigation_manager: "supervisor",
    forensic_analyst: "analyst",
    fraud_analyst: "investigator",
    soc_analyst: "soc_analyst",
    viewer: "auditor",
  };
  return {
    id: str(o, "id", "userId") ?? crypto.randomUUID(),
    name: str(o, "name", "displayName", "fullName") ?? str(o, "email") ?? "—",
    email: str(o, "email") ?? "unknown@forensidrive.local",
    role: roleMap[role] ?? "analyst",
    team: str(o, "team", "tenantName"),
    active: o.active !== false,
    lastActiveAt: str(o, "lastActiveAt", "lastSeenAt"),
  };
}

function looseReport(o: Record<string, unknown>): ReportItem {
  return {
    id: str(o, "id") ?? crypto.randomUUID(),
    title: str(o, "title", "name") ?? "تقرير",
    investigationId: str(o, "investigationId", "caseId"),
    type: str(o, "type", "reportType"),
    status: str(o, "status", "approvalStatus"),
    generatedBy: str(o, "generatedBy", "authorName"),
    generatedAt: str(o, "generatedAt", "createdAt"),
  };
}

/* --- list-item projections (shared by mock + live) --------- */

function evidenceListItem(e: Evidence): EvidenceListItem {
  return {
    id: e.id,
    evidenceId: e.evidenceId,
    caseId: e.caseId,
    filename: e.filename,
    sha256: e.sha256,
    mimeType: e.mimeType,
    sizeBytes: e.sizeBytes,
    source: e.source,
    acquiredAt: e.acquiredAt,
    integrityStatus: e.integrityStatus,
    sealed: e.sealed,
    acquiredByName: e.acquiredBy.name,
  };
}

function alertListItem(a: WazuhAlert): WazuhAlertListItem {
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

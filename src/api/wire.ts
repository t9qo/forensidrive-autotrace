import { z } from "zod";

/**
 * Wire schemas — the *exact* shapes the backend returns (`openapi/openapi.yaml`
 * + `src/server/http/api-router.ts`). The `live` service branch parses responses
 * with these, then `src/api/mappers.ts` projects them onto the frontend domain
 * model. This is the "do not bypass Zod validation" guarantee for live data.
 *
 * Objects the contract leaves opaque (`additionalProperties: true`) are parsed
 * as loose records and mapped defensively.
 */

const IsoDateTime = z.string();
const Uuid = z.string();

export const WireMoney = z.object({
  value: z.number(),
  currency: z.string(),
});

export const WireRiskReference = z.object({
  type: z.enum(["CLAIM", "ALERT", "EVIDENCE", "ENTITY", "TELEMETRY"]),
  id: z.string(),
  label: z.string().optional(),
});

export const WireRiskFactor = z.object({
  factorType: z.string(),
  description: z.string(),
  weight: z.number().int(),
  source: z.string(),
  confidence: z.number().min(0).max(1).optional(),
  references: z.array(WireRiskReference).default([]),
});

export const WireRiskAssessment = z.object({
  id: Uuid.optional(),
  score: z.number().int().min(0).max(100),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  baseline: z.number().int().default(0),
  rawTotal: z.number().int().optional(),
  generatedAt: IsoDateTime.optional(),
  modelOrRuleVersion: z.string().default("fraud-rules/1.0.0"),
  provenance: z.enum(["OPERATIONAL", "SIMULATION"]).default("OPERATIONAL"),
  factors: z.array(WireRiskFactor).default([]),
});
export type WireRiskAssessment = z.infer<typeof WireRiskAssessment>;

export const WireClaimDetail = z.object({
  id: Uuid,
  claimId: z.string(),
  status: z.string(),
  policyId: z.string(),
  vehicleId: Uuid,
  accidentId: Uuid.optional(),
  insuredPartyId: Uuid.optional(),
  claimAmount: WireMoney,
  assignedInvestigatorId: Uuid.optional(),
  linkedInvestigationId: Uuid.optional(),
  riskAssessment: WireRiskAssessment,
}).passthrough();
export type WireClaimDetail = z.infer<typeof WireClaimDetail>;

export const WireInvestigationDetail = z.object({
  id: Uuid,
  caseId: z.string(),
  title: z.string(),
  status: z.enum(["NEW", "TRIAGE", "UNDER_INVESTIGATION", "WAITING_REVIEW", "ESCALATED", "CLOSED"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  disposition: z.enum(["FRAUD_CONFIRMED", "FRAUD_SUSPECTED", "NO_FRAUD", "INCONCLUSIVE"]).optional(),
  ownerId: Uuid,
  memberIds: z.array(Uuid).default([]),
  linkedClaimId: Uuid.optional(),
  linkedVehicleId: Uuid.optional(),
  findingCount: z.number().int().default(0),
  evidenceCount: z.number().int().default(0),
  alertCount: z.number().int().default(0),
  version: z.number().int().default(1),
}).passthrough();
export type WireInvestigationDetail = z.infer<typeof WireInvestigationDetail>;

export const WireCustodyEvent = z.object({
  id: Uuid,
  action: z.enum([
    "COLLECTED", "UPLOADED", "HASHED", "ACCESSED", "DOWNLOADED",
    "TRANSFERRED", "VERIFIED", "VERIFICATION_FAILED", "EXPORTED",
  ]),
  actorId: Uuid,
  occurredAt: IsoDateTime,
  requestId: Uuid.optional(),
  hashAtCheckpoint: z.string().optional(),
  purpose: z.string().optional(),
});

export const WireEvidenceDetail = z.object({
  id: Uuid,
  evidenceId: z.string(),
  investigationId: Uuid,
  originalFilename: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int(),
  source: z.string(),
  acquiredBy: Uuid,
  acquisitionTimestamp: IsoDateTime,
  sha256: z.string(),
  integrityStatus: z.enum(["PENDING", "UNVERIFIED", "VERIFIED", "FAILED"]),
  classification: z.string().optional(),
  chainOfCustody: z.array(WireCustodyEvent).default([]),
}).passthrough();
export type WireEvidenceDetail = z.infer<typeof WireEvidenceDetail>;

export const WireWazuhAlert = z.object({
  id: Uuid,
  sourceAlertId: z.string().optional(),
  ruleId: z.string(),
  ruleLevel: z.number().int().min(0).max(16),
  severity: z.enum(["INFO", "LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  ruleDescription: z.string(),
  ruleGroups: z.array(z.string()).default([]),
  agent: z.object({ id: z.string(), name: z.string(), ip: z.string().optional() }),
  timestamp: IsoDateTime,
  location: z.string().optional(),
  normalizerVersion: z.string().optional(),
  rawMetadata: z.record(z.string(), z.unknown()).optional(),
  linkedInvestigationId: Uuid.optional(),
}).passthrough();
export type WireWazuhAlert = z.infer<typeof WireWazuhAlert>;

export const WireTimelineEvent = z.object({
  id: Uuid,
  eventType: z.string(),
  timestamp: IsoDateTime,
  source: z.enum([
    "CLAIM", "ACCIDENT", "EVIDENCE", "WAZUH", "INVESTIGATION",
    "FINDING", "USER_ACTIVITY", "VEHICLE_TELEMETRY",
  ]),
  sourceReference: z.string(),
  actorId: Uuid.optional(),
  title: z.string(),
  description: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
}).passthrough();

export type WireTimelineEvent = z.infer<typeof WireTimelineEvent>;

export const WireInvestigationTimeline = z.object({
  items: z.array(WireTimelineEvent).default([]),
  nextCursor: z.string().nullable().default(null),
});

export const WireScenarioResult = z.object({
  runId: Uuid.optional(),
  provenance: z.literal("SIMULATION"),
  riskAssessment: WireRiskAssessment,
  recommendation: z.enum(["NO_ACTION", "MONITOR", "REQUEST_DOCUMENTS", "OPEN_INVESTIGATION"]),
  promotedFindingId: Uuid.optional(),
}).passthrough();
export type WireScenarioResult = z.infer<typeof WireScenarioResult>;

export const WireLogin = z.object({
  token: z.string(),
  tokenType: z.string().default("Bearer"),
  expiresAt: IsoDateTime,
  user: z.record(z.string(), z.unknown()),
});
export type WireLogin = z.infer<typeof WireLogin>;

const WirePaginationFields = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export const wirePaginated = <T extends z.ZodTypeAny>(item: T) =>
  WirePaginationFields.extend({ items: z.array(item) });

/** Opaque object list (vehicles, accidents, users, reports, scenarios). */
export const WireLooseObject = z.record(z.string(), z.unknown());
export const WireLoosePaginated = wirePaginated(WireLooseObject);

export const WireDashboardSummary = z.object({
  generatedAt: IsoDateTime.optional(),
  summary: z.record(z.string(), z.number()).default({}),
  fraudRisk: z.record(z.string(), z.unknown()).default({}),
  criticalAlerts: z.array(WireWazuhAlert).default([]),
  highRiskClaims: z.array(WireClaimDetail).default([]),
  fraudDistribution: z.array(z.record(z.string(), z.unknown())).default([]),
  recentActivity: z.array(z.record(z.string(), z.unknown())).default([]),
}).passthrough();
export type WireDashboardSummary = z.infer<typeof WireDashboardSummary>;

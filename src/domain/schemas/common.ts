import { z } from "zod";

/* ---------------------------------------------------------------------------
 * ForensiDrive API contract — shared primitives.
 *
 * Every schema here is the single source of truth for a wire shape. The mock
 * layer (src/mocks) and the live HTTP layer (src/api) both produce data that
 * validates against these. UI code consumes only the inferred types.
 * ------------------------------------------------------------------------- */

/** ISO-8601 timestamp, always UTC. Rendered client-side in the operator's tz. */
export const IsoDateTime = z.string().datetime({ offset: true });

/** Opaque server id. Format is not significant to the client. */
export const Id = z.string().min(1);

/** Money is never a bare number on the wire. */
export const Money = z.object({
  value: z.number(),
  currency: z.string().length(3).default("SAR"),
});
export type Money = z.infer<typeof Money>;

/** A GPS fix. `spoofingSuspected` is set by backend telematics analysis. */
export const GeoPoint = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracyMeters: z.number().nonnegative().optional(),
  spoofingSuspected: z.boolean().optional(),
});
export type GeoPoint = z.infer<typeof GeoPoint>;

export const PlaceRef = z.object({
  point: GeoPoint.optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  region: z.string().optional(),
});
export type PlaceRef = z.infer<typeof PlaceRef>;

/* --- Enumerations ---------------------------------------------------------- */

/** Wazuh-derived severity bucket. See src/lib/constants/severity.ts. */
export const Severity = z.enum(["info", "low", "medium", "high", "critical"]);
export type Severity = z.infer<typeof Severity>;

export const Priority = z.enum(["low", "medium", "high", "critical"]);
export type Priority = z.infer<typeof Priority>;

/** Risk band for a 0–100 fraud-risk score. */
export const RiskBand = z.enum(["low", "medium", "high", "critical"]);
export type RiskBand = z.infer<typeof RiskBand>;

/**
 * Investigation lifecycle. Mirrors the backend state machine
 * (`src/server/domain/investigation-state-machine.ts`), lower-cased for the UI.
 * Transition rules live in `src/lib/constants/status.ts` (CASE_TRANSITIONS).
 */
export const CaseStatus = z.enum([
  "new",
  "triage",
  "under_investigation",
  "waiting_review",
  "escalated",
  "closed",
]);
export type CaseStatus = z.infer<typeof CaseStatus>;

export const CaseDisposition = z.enum([
  "fraud_confirmed",
  "fraud_suspected",
  "no_fraud",
  "inconclusive",
]);
export type CaseDisposition = z.infer<typeof CaseDisposition>;

export const ClaimStatus = z.enum([
  "submitted",
  "under_review",
  "investigating",
  "approved",
  "rejected",
  "paid",
  "withdrawn",
]);
export type ClaimStatus = z.infer<typeof ClaimStatus>;

export const IntegrityStatus = z.enum([
  "verified",
  "unverified",
  "failed",
  "pending",
]);
export type IntegrityStatus = z.infer<typeof IntegrityStatus>;

export const Confidence = z.enum(["low", "medium", "high"]);
export type Confidence = z.infer<typeof Confidence>;

/**
 * Categories of value that must render LTR + monospace inside an RTL layout.
 * Consumed by <TechnicalValue kind="…" />.
 */
export const TechnicalValueKind = z.enum([
  "vin",
  "plate",
  "ip",
  "hash",
  "url",
  "wazuh_rule_id",
  "case_id",
  "claim_id",
  "evidence_id",
  "policy_id",
  "phone",
  "email",
  "coordinates",
  "device_id",
  "generic",
]);
export type TechnicalValueKind = z.infer<typeof TechnicalValueKind>;

/* --- User / actor -------------------------------------------------------- */

export const UserRole = z.enum([
  "investigator",
  "analyst",
  "soc_analyst",
  "supervisor",
  "admin",
  "auditor",
]);
export type UserRole = z.infer<typeof UserRole>;

export const UserRef = z.object({
  id: Id,
  name: z.string(),
  role: UserRole,
  team: z.string().optional(),
  avatarUrl: z.string().url().optional(),
});
export type UserRef = z.infer<typeof UserRef>;

export const User = UserRef.extend({
  email: z.string().email(),
  active: z.boolean().default(true),
  lastActiveAt: IsoDateTime.optional(),
});
export type User = z.infer<typeof User>;

/* --- List / pagination envelope ---------------------------------------- */

export const SortOrder = z.enum(["asc", "desc"]);
export type SortOrder = z.infer<typeof SortOrder>;

export interface ListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  order?: SortOrder;
  q?: string;
  /** Free-form facet filters, e.g. { severity: ["high","critical"] }. */
  filters?: Record<string, string | string[] | undefined>;
}

export const paginated = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  });

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/** Normalised API error surfaced to the UI layer. */
export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

/* --- KPI / trend -------------------------------------------------------- */

export const Trend = z.enum(["up", "down", "flat"]);
export type Trend = z.infer<typeof Trend>;

export const KpiMetric = z.object({
  value: z.number(),
  /** Signed change over `deltaWindowDays`. */
  delta: z.number(),
  deltaWindowDays: z.number().int().positive(),
  trend: Trend,
  /** Whether an upward movement is good (false for "critical alerts"). */
  higherIsBetter: z.boolean().default(true),
});
export type KpiMetric = z.infer<typeof KpiMetric>;

export const TimeSeriesPoint = z.object({
  t: IsoDateTime,
  value: z.number(),
});
export type TimeSeriesPoint = z.infer<typeof TimeSeriesPoint>;

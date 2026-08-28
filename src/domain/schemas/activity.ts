import { z } from "zod";
import { Confidence, Id, IsoDateTime, Severity, UserRef } from "./common";

/* --- Recent investigation activity feed (dashboard + case sidebar) ------ */

export const ActivityObjectType = z.enum([
  "claim",
  "case",
  "evidence",
  "alert",
  "finding",
  "note",
  "entity",
  "report",
  "vehicle",
]);
export type ActivityObjectType = z.infer<typeof ActivityObjectType>;

export const ActivityVerb = z.enum([
  "created",
  "updated",
  "status_changed",
  "assigned",
  "commented",
  "linked",
  "unlinked",
  "escalated",
  "closed",
  "uploaded",
  "verified",
  "generated",
]);
export type ActivityVerb = z.infer<typeof ActivityVerb>;

export const ActivityEvent = z.object({
  id: Id,
  at: IsoDateTime,
  actor: UserRef,
  verb: ActivityVerb,
  objectType: ActivityObjectType,
  objectId: Id,
  objectLabel: z.string(),
  caseId: Id.optional(),
  claimId: Id.optional(),
  /** Pre-rendered Arabic summary, e.g. "أضافت دليلاً جديداً إلى القضية". */
  summary: z.string(),
  severity: Severity.optional(),
});
export type ActivityEvent = z.infer<typeof ActivityEvent>;

/* --- Forensic timeline event (case / claim timeline tab) --------------- */

export const TimelineEventCategory = z.enum([
  "incident",
  "telematics",
  "financial",
  "communication",
  "security_alert",
  "evidence",
  "investigator_action",
  "policy",
  "system",
]);
export type TimelineEventCategory = z.infer<typeof TimelineEventCategory>;

export const TimelineEvent = z.object({
  id: Id,
  /** Which dataset/source timeline this came from (Timesketch-style). */
  sourceId: z.string(),
  sourceLabel: z.string(),
  at: IsoDateTime,
  endAt: IsoDateTime.optional(),
  title: z.string(),
  category: TimelineEventCategory,
  description: z.string().optional(),
  /** Structured, technical key/value fields shown in the side inspector. */
  fields: z.record(z.string(), z.string()).default({}),
  linkedEntityIds: z.array(Id).default([]),
  linkedEvidenceIds: z.array(Id).default([]),
  linkedAlertIds: z.array(Id).default([]),
  confidence: Confidence.optional(),
  annotations: z
    .object({
      flagged: z.boolean().default(false),
      tags: z.array(z.string()).default([]),
      comments: z
        .array(
          z.object({
            id: Id,
            author: UserRef,
            at: IsoDateTime,
            body: z.string(),
          }),
        )
        .default([]),
    })
    .default({ flagged: false, tags: [], comments: [] }),
});
export type TimelineEvent = z.infer<typeof TimelineEvent>;

/* --- Audit log (immutable) ------------------------------------------------ */

export const AuditLogEntry = z.object({
  id: Id,
  at: IsoDateTime,
  actor: UserRef,
  action: z.string(),
  targetType: ActivityObjectType,
  targetId: Id,
  targetLabel: z.string().optional(),
  /** Field-level diff, when applicable. */
  changes: z
    .array(
      z.object({
        field: z.string(),
        before: z.string().nullable(),
        after: z.string().nullable(),
      }),
    )
    .default([]),
  ip: z.string().optional(),
  userAgent: z.string().optional(),
});
export type AuditLogEntry = z.infer<typeof AuditLogEntry>;

/* --- Notes ------------------------------------------------------------- */

export const Note = z.object({
  id: Id,
  parentType: ActivityObjectType,
  parentId: Id,
  author: UserRef,
  /** Arabic-first markdown. */
  body: z.string(),
  pinned: z.boolean().default(false),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime.optional(),
});
export type Note = z.infer<typeof Note>;

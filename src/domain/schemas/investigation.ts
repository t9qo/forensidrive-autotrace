import { z } from "zod";
import {
  CaseDisposition,
  CaseStatus,
  Confidence,
  Id,
  IsoDateTime,
  Priority,
  Severity,
  UserRef,
} from "./common";

export const Finding = z.object({
  id: Id,
  caseId: Id,
  title: z.string(),
  description: z.string(),
  severity: Severity,
  confidence: Confidence,
  /** Distinguishes a confirmed investigative finding from a lab simulation. */
  simulated: z.boolean().default(false),
  author: UserRef,
  createdAt: IsoDateTime,
  supportingEvidenceIds: z.array(Id).default([]),
  supportingAlertIds: z.array(Id).default([]),
  tags: z.array(z.string()).default([]),
});
export type Finding = z.infer<typeof Finding>;

export const CaseTaskStatus = z.enum(["todo", "in_progress", "blocked", "done"]);
export type CaseTaskStatus = z.infer<typeof CaseTaskStatus>;

export const CaseTask = z.object({
  id: Id,
  caseId: Id,
  title: z.string(),
  status: CaseTaskStatus,
  assignee: UserRef.optional(),
  dueAt: IsoDateTime.optional(),
  createdAt: IsoDateTime,
});
export type CaseTask = z.infer<typeof CaseTask>;

/** Investigation (Case) aggregate — Investigation Workspace header + tabs. */
export const Investigation = z.object({
  id: Id,
  caseId: z.string(), // human ref, e.g. CASE-2026-0142 — render LTR
  title: z.string(),
  status: CaseStatus,
  priority: Priority,
  disposition: CaseDisposition.optional(),
  classification: z.string().optional(), // e.g. "احتيال مطالبة — حادث مُدبّر"
  summary: z.string().optional(),
  /** Optimistic-concurrency version — sent back as `If-Match: "<version>"`. */
  version: z.number().int().positive().optional(),
  ownerId: Id.optional(),
  memberIds: z.array(Id).optional(),
  leadInvestigator: UserRef,
  analysts: z.array(UserRef).default([]),
  linkedClaimId: Id.optional(),
  linkedVehicleId: Id.optional(),
  linkedEvidenceIds: z.array(Id).default([]),
  linkedAlertIds: z.array(Id).default([]),
  linkedEntityIds: z.array(Id).default([]),
  findingCount: z.number().int().nonnegative().default(0),
  evidenceCount: z.number().int().nonnegative().optional(),
  alertCount: z.number().int().nonnegative().optional(),
  openTaskCount: z.number().int().nonnegative().default(0),
  openedAt: IsoDateTime.optional(),
  dueAt: IsoDateTime.optional(),
  closedAt: IsoDateTime.optional(),
  updatedAt: IsoDateTime.optional(),
});
export type Investigation = z.infer<typeof Investigation>;

export const InvestigationListItem = Investigation.pick({
  id: true,
  caseId: true,
  title: true,
  status: true,
  priority: true,
  disposition: true,
  linkedClaimId: true,
  findingCount: true,
  openTaskCount: true,
  openedAt: true,
  dueAt: true,
  updatedAt: true,
}).extend({
  leadInvestigatorName: z.string(),
});
export type InvestigationListItem = z.infer<typeof InvestigationListItem>;

/** Primary actions available on the Investigation Workspace. */
export const InvestigationAction = z.enum([
  "add_evidence",
  "add_finding",
  "link_alert",
  "assign_analyst",
  "escalate",
  "generate_report",
  "close_case",
]);
export type InvestigationAction = z.infer<typeof InvestigationAction>;

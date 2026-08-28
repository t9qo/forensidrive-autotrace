import { z } from "zod";
import { Id, IntegrityStatus, IsoDateTime, UserRef } from "./common";

export const EvidenceSource = z.enum([
  "device_extraction",
  "cctv",
  "dashcam",
  "telematics",
  "document_upload",
  "network_capture",
  "mobile_forensics",
  "external_partner",
  "field_photo",
]);
export type EvidenceSource = z.infer<typeof EvidenceSource>;

export const CustodyAction = z.enum([
  "acquired",
  "hashed",
  "transferred",
  "analyzed",
  "sealed",
  "released",
  "verified",
  "integrity_check_failed",
]);
export type CustodyAction = z.infer<typeof CustodyAction>;

export const ChainOfCustodyEntry = z.object({
  id: Id,
  at: IsoDateTime,
  actor: UserRef,
  action: CustodyAction,
  fromParty: z.string().optional(),
  toParty: z.string().optional(),
  location: z.string().optional(),
  /** Hash recomputed at this checkpoint, if the action involved verification. */
  hashAtCheckpoint: z.string().optional(),
  note: z.string().optional(),
});
export type ChainOfCustodyEntry = z.infer<typeof ChainOfCustodyEntry>;

export const EvidenceClassification = z.enum([
  "internal",
  "restricted",
  "highly_restricted",
]);
export type EvidenceClassification = z.infer<typeof EvidenceClassification>;

export const Evidence = z.object({
  id: Id,
  evidenceId: z.string(), // human ref, e.g. EVD-2026-0219-004 — render LTR
  caseId: Id.optional(),
  investigationId: Id.optional(),
  claimId: Id.optional(),
  filename: z.string(),
  sha256: z.string().length(64),
  md5: z.string().length(32).optional(),
  mimeType: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  source: EvidenceSource,
  acquiredBy: UserRef,
  acquiredAt: IsoDateTime,
  integrityStatus: IntegrityStatus,
  classification: EvidenceClassification.optional(),
  /** Set when integrityStatus is "verified" or "failed". */
  lastVerifiedAt: IsoDateTime.optional(),
  storageLocation: z.string().optional(),
  description: z.string().optional(),
  sealed: z.boolean().default(false),
  chainOfCustody: z.array(ChainOfCustodyEntry).default([]),
  tags: z.array(z.string()).default([]),
  createdAt: IsoDateTime.optional(),
});
export type Evidence = z.infer<typeof Evidence>;

export const EvidenceListItem = Evidence.pick({
  id: true,
  evidenceId: true,
  caseId: true,
  filename: true,
  sha256: true,
  mimeType: true,
  sizeBytes: true,
  source: true,
  acquiredAt: true,
  integrityStatus: true,
  sealed: true,
}).extend({
  acquiredByName: z.string(),
});
export type EvidenceListItem = z.infer<typeof EvidenceListItem>;

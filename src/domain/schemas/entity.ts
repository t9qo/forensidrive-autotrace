import { z } from "zod";
import { Id, IsoDateTime } from "./common";

export const EntityType = z.enum([
  "person",
  "organization",
  "vehicle",
  "phone",
  "email",
  "bank_account",
  "repair_shop",
  "address",
  "ip_address",
  "device",
  "policy",
]);
export type EntityType = z.infer<typeof EntityType>;

export const EntityRiskFlag = z.enum([
  "sanctioned",
  "known_fraud_ring",
  "multiple_identities",
  "high_claim_frequency",
  "flagged_repair_network",
  "disputed_ownership",
]);
export type EntityRiskFlag = z.infer<typeof EntityRiskFlag>;

export const Entity = z.object({
  id: Id,
  type: EntityType,
  label: z.string(),
  /** Canonical identifier — rendered LTR when it is technical (IP, IBAN, VIN). */
  identifier: z.string().optional(),
  riskFlags: z.array(EntityRiskFlag).default([]),
  linkedClaimIds: z.array(Id).default([]),
  linkedCaseIds: z.array(Id).default([]),
  linkedAlertIds: z.array(Id).default([]),
  firstSeenAt: IsoDateTime.optional(),
  lastSeenAt: IsoDateTime.optional(),
  notes: z.string().optional(),
});
export type Entity = z.infer<typeof Entity>;

export const EntityRelation = z.enum([
  "owns",
  "insured_by",
  "repaired_by",
  "employed_by",
  "related_to",
  "transacted_with",
  "co_claimant",
  "shares_address",
  "shares_device",
]);
export type EntityRelation = z.infer<typeof EntityRelation>;

export const EntityRelationship = z.object({
  id: Id,
  fromEntityId: Id,
  toEntityId: Id,
  relation: EntityRelation,
  since: IsoDateTime.optional(),
  /** Higher = more suspicious co-occurrence. */
  strength: z.number().min(0).max(1).optional(),
  sourceCaseId: Id.optional(),
});
export type EntityRelationship = z.infer<typeof EntityRelationship>;

/** Graph payload for the Entities tab. */
export const EntityGraph = z.object({
  nodes: z.array(Entity),
  edges: z.array(EntityRelationship),
});
export type EntityGraph = z.infer<typeof EntityGraph>;

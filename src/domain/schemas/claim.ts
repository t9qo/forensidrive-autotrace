import { z } from "zod";
import {
  ClaimStatus,
  Id,
  IsoDateTime,
  Money,
  PlaceRef,
  UserRef,
} from "./common";
import { RiskScore } from "./risk";

export const CoverageType = z.enum([
  "comprehensive",
  "third_party",
  "third_party_fire_theft",
  "own_damage",
]);
export type CoverageType = z.infer<typeof CoverageType>;

export const PartyRef = z.object({
  id: Id,
  name: z.string(),
  nationalIdMasked: z.string().optional(),
});
export type PartyRef = z.infer<typeof PartyRef>;

export const RepairShopRef = z.object({
  id: Id,
  name: z.string(),
  network: z.enum(["approved", "non_network", "flagged"]).optional(),
  city: z.string().optional(),
});
export type RepairShopRef = z.infer<typeof RepairShopRef>;

/**
 * Full claim aggregate — the Claim Workspace header + overview consume this.
 *
 * Fields the backend `ClaimDetail` does not yet carry (VIN, plate, policyholder
 * name, coverage, insurer, location, dates) are optional: the mock supplies
 * them all; the `live` mapper fills the subset the API returns and the UI
 * degrades gracefully. See docs/frontend-architecture.md · "live contract gaps".
 */
export const Claim = z.object({
  id: Id,
  claimId: z.string(), // human reference, e.g. CLM-2026-004871 — render LTR
  status: ClaimStatus,
  policyId: z.string(),
  coverageType: CoverageType.optional(),
  insurer: z.string().optional(),
  policyholder: PartyRef.optional(),
  vehicleId: Id,
  vin: z.string().length(17).optional(),
  plate: z.string().optional(),
  accidentId: Id.optional(),
  incidentDate: IsoDateTime.optional(),
  submittedAt: IsoDateTime.optional(),
  claimAmount: Money,
  reserveAmount: Money.optional(),
  location: PlaceRef.optional(),
  repairShop: RepairShopRef.optional(),
  assignedInvestigator: UserRef.optional(),
  assignedInvestigatorId: Id.optional(),
  fraudRisk: RiskScore,
  linkedCaseId: Id.optional(),
  slaDueAt: IsoDateTime.optional(),
  createdAt: IsoDateTime.optional(),
  updatedAt: IsoDateTime.optional(),
});
export type Claim = z.infer<typeof Claim>;

/** Row shape for the claims table and dashboard "High-Risk Claims". */
export const ClaimListItem = z.object({
  id: Id,
  claimId: z.string(),
  status: ClaimStatus,
  policyholderName: z.string(),
  insurer: z.string(),
  vehicleLabel: z.string(), // "Toyota Camry 2022"
  plate: z.string(),
  incidentDate: IsoDateTime,
  claimAmount: Money,
  riskValue: z.number().int().min(0).max(100),
  riskBand: RiskScore.shape.band,
  assignedInvestigatorName: z.string().optional(),
  linkedCaseId: Id.optional(),
  slaDueAt: IsoDateTime.optional(),
});
export type ClaimListItem = z.infer<typeof ClaimListItem>;

export const FraudTypeDistribution = z.object({
  type: z.enum([
    "staged_accident",
    "exaggerated_damage",
    "phantom_vehicle",
    "prior_damage",
    "identity_misrepresentation",
    "repair_inflation",
    "jump_in",
    "no_fraud_indicators",
  ]),
  count: z.number().int().nonnegative(),
});
export type FraudTypeDistribution = z.infer<typeof FraudTypeDistribution>;

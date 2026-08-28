import { z } from "zod";
import { Id, IntegrityStatus, IsoDateTime, Money, Severity, UserRef } from "./common";
import { RiskScore, ScenarioRecommendation } from "./risk";

/**
 * Backend command payload (`openapi RiskInputs`). `ScenarioInputs` below is the
 * richer UI form; `toRiskInputs()` in src/api/mappers projects onto this.
 */
export const RiskInputs = z.object({
  priorClaimsCount: z.number().int().nonnegative(),
  priorClaimsWindowDays: z.number().int().positive(),
  telematicsAnomaly: z.boolean(),
  highestAlertSeverity: z.enum(["INFO", "LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  evidenceIntegrityFailure: z.boolean(),
  repairNetworkFlagged: z.boolean(),
});
export type RiskInputs = z.infer<typeof RiskInputs>;

/* ---------------------------------------------------------------------------
 * Scenario Lab — "what-if" fraud-risk simulation.
 *
 * A scenario is EXPLICITLY a simulation. Its result is never persisted onto a
 * real claim or case unless an investigator promotes it, at which point it
 * becomes a Finding with `simulated: false` and provenance recorded.
 * ------------------------------------------------------------------------- */

export const ScenarioInputs = z.object({
  claimAmount: Money,
  vehicleSpeedKph: z.number().nonnegative(),
  gpsConsistent: z.boolean(),
  gpsSpoofingSuspected: z.boolean(),
  alertSeverity: Severity,
  priorClaimsCount: z.number().int().nonnegative(),
  priorClaimsWindowDays: z.number().int().positive(),
  evidenceIntegrity: IntegrityStatus,
  telematicsAnomaly: z.boolean(),
  repairNetworkFlagged: z.boolean(),
  policyholderTenureMonths: z.number().int().nonnegative(),
});
export type ScenarioInputs = z.infer<typeof ScenarioInputs>;

export const ScenarioResult = z.object({
  /** Present when the backend engine ran it. */
  runId: Id.optional(),
  /** Always simulated. */
  riskScore: RiskScore,
  /** Difference vs the baseline claim the scenario was seeded from. */
  deltaVsBaseline: z.number().int().optional(),
  /** Plain-language Arabic interpretation of the simulated outcome. */
  narrative: z.string(),
  recommendation: ScenarioRecommendation,
  /** Set once promoted into a real case finding. */
  promotedFindingId: Id.optional(),
});
export type ScenarioResult = z.infer<typeof ScenarioResult>;

export const Scenario = z.object({
  id: Id,
  name: z.string(),
  baselineClaimId: Id.optional(),
  inputs: ScenarioInputs,
  result: ScenarioResult,
  createdBy: UserRef,
  createdAt: IsoDateTime,
  /** Set if this scenario was promoted into a real case finding. */
  promotedToFindingId: Id.optional(),
});
export type Scenario = z.infer<typeof Scenario>;

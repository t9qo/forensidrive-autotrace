import { z } from "zod";
import { Id, IsoDateTime, PlaceRef, Severity } from "./common";

export const AccidentType = z.enum([
  "collision",
  "single_vehicle",
  "theft",
  "fire",
  "flood",
  "vandalism",
  "hail",
  "rollover",
  "animal",
  "other",
]);
export type AccidentType = z.infer<typeof AccidentType>;

export const AccidentStatus = z.enum([
  "reported",
  "verified",
  "disputed",
  "linked_to_claim",
  "closed",
]);
export type AccidentStatus = z.infer<typeof AccidentStatus>;

export const Accident = z.object({
  id: Id,
  reference: z.string(),
  vehicleId: Id,
  type: AccidentType,
  status: AccidentStatus,
  severity: Severity,
  occurredAt: IsoDateTime,
  reportedAt: IsoDateTime,
  location: PlaceRef,
  description: z.string(),
  weatherConditions: z.string().optional(),
  roadConditions: z.string().optional(),
  policeReportNumber: z.string().optional(),
  thirdPartyInvolved: z.boolean().default(false),
  injuriesReported: z.boolean().default(false),
  estimatedSpeedKph: z.number().nonnegative().optional(),
  airbagDeployed: z.boolean().optional(),
  telematicsCorroborated: z.boolean().optional(),
  claimId: Id.optional(),
  createdAt: IsoDateTime,
});
export type Accident = z.infer<typeof Accident>;

export const AccidentListItem = Accident.pick({
  id: true,
  reference: true,
  vehicleId: true,
  type: true,
  status: true,
  severity: true,
  occurredAt: true,
  location: true,
  thirdPartyInvolved: true,
  telematicsCorroborated: true,
  claimId: true,
});
export type AccidentListItem = z.infer<typeof AccidentListItem>;

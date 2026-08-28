import { z } from "zod";
import { Id, IsoDateTime, PlaceRef } from "./common";

export const VehicleMonitoringStatus = z.enum([
  "active",
  "inactive",
  "device_offline",
  "decommissioned",
]);
export type VehicleMonitoringStatus = z.infer<typeof VehicleMonitoringStatus>;

export const VehicleRiskFlag = z.enum([
  "prior_total_loss",
  "odometer_rollback_suspected",
  "gps_anomaly",
  "harsh_driving",
  "salvage_title",
  "multiple_owners_short_period",
  "cross_border_movement",
]);
export type VehicleRiskFlag = z.infer<typeof VehicleRiskFlag>;

export const Vehicle = z.object({
  id: Id,
  vin: z.string().length(17),
  plate: z.string(),
  make: z.string(),
  model: z.string(),
  year: z.number().int().min(1980).max(2100),
  color: z.string().optional(),
  bodyType: z.string().optional(),
  ownerName: z.string(),
  policyId: z.string().optional(),
  insurer: z.string().optional(),
  telematicsDeviceId: z.string().optional(),
  monitoringStatus: VehicleMonitoringStatus,
  registrationRegion: z.string().optional(),
  odometerKm: z.number().nonnegative().optional(),
  riskFlags: z.array(VehicleRiskFlag).default([]),
  openClaimCount: z.number().int().nonnegative().default(0),
  lastTelemetryAt: IsoDateTime.optional(),
  lastKnownLocation: PlaceRef.optional(),
  createdAt: IsoDateTime,
});
export type Vehicle = z.infer<typeof Vehicle>;

/** Compact shape for tables and pickers. */
export const VehicleListItem = Vehicle.pick({
  id: true,
  vin: true,
  plate: true,
  make: true,
  model: true,
  year: true,
  ownerName: true,
  monitoringStatus: true,
  riskFlags: true,
  openClaimCount: true,
  lastTelemetryAt: true,
});
export type VehicleListItem = z.infer<typeof VehicleListItem>;

/* --- Telematics sample (used by timeline + scenario baselines) ---------- */

export const TelematicsSample = z.object({
  id: Id,
  vehicleId: Id,
  at: IsoDateTime,
  speedKph: z.number().nonnegative(),
  headingDeg: z.number().min(0).max(360).optional(),
  location: PlaceRef.optional(),
  hardBraking: z.boolean().optional(),
  impactG: z.number().optional(),
  ignitionOn: z.boolean().optional(),
  anomalyScore: z.number().min(0).max(1).optional(),
});
export type TelematicsSample = z.infer<typeof TelematicsSample>;

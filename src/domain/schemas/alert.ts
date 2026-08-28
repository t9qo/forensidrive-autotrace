import { z } from "zod";
import { Id, IsoDateTime, Severity } from "./common";

export const AlertStatus = z.enum([
  "new",
  "acknowledged",
  "in_investigation",
  "closed",
  "false_positive",
]);
export type AlertStatus = z.infer<typeof AlertStatus>;

export const WazuhAgent = z.object({
  id: z.string(), // Wazuh agent id, e.g. "007" — render LTR
  name: z.string(),
  ip: z.string().optional(),
});
export type WazuhAgent = z.infer<typeof WazuhAgent>;

export const MitreRef = z.object({
  tactics: z.array(z.string()).default([]),
  techniques: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
});
export type MitreRef = z.infer<typeof MitreRef>;

export const WazuhAlert = z.object({
  id: Id,
  /** Backend source alert id (`source_instance_id`+`source_alert_id`). */
  sourceAlertId: z.string().optional(),
  /** Wazuh rule id, always displayed LTR. */
  ruleId: z.string(),
  ruleLevel: z.number().int().min(0).max(16),
  /** Server-assigned bucket (authoritative). Falls back to severityFromRuleLevel. */
  severity: Severity,
  ruleDescription: z.string(),
  ruleGroups: z.array(z.string()).default([]),
  agent: WazuhAgent,
  /** Vehicle / telematics device / server this alert concerns. */
  assetId: Id.optional(),
  assetLabel: z.string().optional(),
  timestamp: IsoDateTime,
  /** Log source / decoder location, e.g. "/var/log/auth.log". */
  location: z.string().optional(),
  decoder: z.string().optional(),
  mitre: MitreRef.optional(),
  /** Operational triage status — mock-only until the backend adds it. */
  status: AlertStatus.default("new"),
  linkedCaseId: Id.optional(),
  /** Approved, size-bounded raw metadata shown in the alert inspector. */
  rawMetadata: z.record(z.string(), z.unknown()).optional(),
  /** Raw Wazuh event JSON string (mock). */
  fullLog: z.string().optional(),
  normalizerVersion: z.string().optional(),
  createdAt: IsoDateTime.optional(),
});
export type WazuhAlert = z.infer<typeof WazuhAlert>;

export const WazuhAlertListItem = WazuhAlert.pick({
  id: true,
  ruleId: true,
  ruleLevel: true,
  severity: true,
  ruleDescription: true,
  agent: true,
  assetLabel: true,
  timestamp: true,
  status: true,
  linkedCaseId: true,
});
export type WazuhAlertListItem = z.infer<typeof WazuhAlertListItem>;

export const AlertSeverityBreakdown = z.object({
  critical: z.number().int().nonnegative(),
  high: z.number().int().nonnegative(),
  medium: z.number().int().nonnegative(),
  low: z.number().int().nonnegative(),
  info: z.number().int().nonnegative(),
});
export type AlertSeverityBreakdown = z.infer<typeof AlertSeverityBreakdown>;

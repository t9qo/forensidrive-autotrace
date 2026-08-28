import type { AlertSeverity } from "../domain/risk-engine";

export const WAZUH_NORMALIZER_VERSION = "wazuh/1.0.0";

export interface NormalizedWazuhAlert {
  sourceInstanceId: string;
  sourceAlertId: string;
  timestamp: string;
  ruleId: string;
  ruleLevel: number;
  severity: AlertSeverity;
  ruleDescription: string;
  ruleGroups: string[];
  agent: { id: string; name: string; ip?: string };
  location?: string;
  decoder?: string;
  mitre?: { ids: string[]; tactics: string[] };
  rawMetadata: Record<string, string>;
  normalizerVersion: typeof WAZUH_NORMALIZER_VERSION;
}

function object(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError(`${field} must be an object`);
  return value as Record<string, unknown>;
}
function string(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${field} must be a non-empty string`);
  return value;
}
function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}
function stringArray(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string").slice(0, 100);
}

export function severityForWazuhLevel(level: number): AlertSeverity {
  if (level >= 13) return "CRITICAL";
  if (level >= 10) return "HIGH";
  if (level >= 7) return "MEDIUM";
  if (level >= 4) return "LOW";
  return "INFO";
}

export function normalizeWazuhAlert(sourceInstanceId: string, payload: unknown): NormalizedWazuhAlert {
  const root = object(payload, "payload");
  const rule = object(root.rule, "rule");
  const agent = object(root.agent, "agent");
  const decoder = root.decoder && typeof root.decoder === "object" ? object(root.decoder, "decoder") : {};
  const mitre = rule.mitre && typeof rule.mitre === "object" ? object(rule.mitre, "rule.mitre") : undefined;
  const level = rule.level;
  if (!Number.isInteger(level) || (level as number) < 0 || (level as number) > 16) throw new TypeError("rule.level must be an integer from 0 to 16");
  const timestamp = string(root.timestamp, "timestamp");
  if (Number.isNaN(Date.parse(timestamp))) throw new TypeError("timestamp must be ISO-8601 compatible");

  const manager = root.manager && typeof root.manager === "object" ? object(root.manager, "manager") : {};
  const cluster = root.cluster && typeof root.cluster === "object" ? object(root.cluster, "cluster") : {};
  return {
    sourceInstanceId: string(sourceInstanceId, "sourceInstanceId"),
    sourceAlertId: string(root.id, "id"),
    timestamp: new Date(timestamp).toISOString(),
    ruleId: string(rule.id, "rule.id"),
    ruleLevel: level as number,
    severity: severityForWazuhLevel(level as number),
    ruleDescription: string(rule.description, "rule.description").slice(0, 2000),
    ruleGroups: stringArray(rule.groups),
    agent: {
      id: string(agent.id, "agent.id"),
      name: string(agent.name, "agent.name"),
      ...(optionalString(agent.ip) ? { ip: optionalString(agent.ip) } : {}),
    },
    ...(optionalString(root.location) ? { location: optionalString(root.location) } : {}),
    ...(optionalString(decoder.name) ? { decoder: optionalString(decoder.name) } : {}),
    ...(mitre ? { mitre: { ids: stringArray(mitre.id), tactics: stringArray(mitre.tactic) } } : {}),
    rawMetadata: {
      ...(optionalString(manager.name) ? { manager: optionalString(manager.name)! } : {}),
      ...(optionalString(cluster.name) ? { cluster: optionalString(cluster.name)! } : {}),
    },
    normalizerVersion: WAZUH_NORMALIZER_VERSION,
  };
}


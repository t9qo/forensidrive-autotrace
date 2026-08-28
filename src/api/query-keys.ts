import type { ListParams } from "@/domain";

/**
 * Single query-key factory. Every hook derives its key here so cache
 * invalidation stays consistent (e.g. mutating a claim invalidates
 * `qk.claims.all`).
 */
export const qk = {
  health: ["health"] as const,
  dashboard: ["dashboard"] as const,

  claims: {
    all: ["claims"] as const,
    list: (params?: ListParams) => ["claims", "list", params ?? {}] as const,
    detail: (id: string) => ["claims", "detail", id] as const,
    risk: (id: string) => ["claims", id, "risk"] as const,
    timeline: (id: string) => ["claims", id, "timeline"] as const,
    evidence: (id: string) => ["claims", id, "evidence"] as const,
    alerts: (id: string) => ["claims", id, "alerts"] as const,
    entities: (id: string) => ["claims", id, "entities"] as const,
    notes: (id: string) => ["claims", id, "notes"] as const,
    audit: (id: string) => ["claims", id, "audit"] as const,
  },

  investigations: {
    all: ["investigations"] as const,
    list: (params?: ListParams) => ["investigations", "list", params ?? {}] as const,
    detail: (id: string) => ["investigations", "detail", id] as const,
    findings: (id: string) => ["investigations", id, "findings"] as const,
    tasks: (id: string) => ["investigations", id, "tasks"] as const,
    timeline: (id: string) => ["investigations", id, "timeline"] as const,
    audit: (id: string) => ["investigations", id, "audit"] as const,
    notes: (id: string) => ["investigations", id, "notes"] as const,
    entities: (id: string) => ["investigations", id, "entities"] as const,
    evidence: (id: string) => ["investigations", id, "evidence"] as const,
    alerts: (id: string) => ["investigations", id, "alerts"] as const,
  },

  reports: {
    all: ["reports"] as const,
    list: (params?: ListParams) => ["reports", "list", params ?? {}] as const,
  },

  auth: {
    me: ["auth", "me"] as const,
  },

  vehicles: {
    all: ["vehicles"] as const,
    list: (params?: ListParams) => ["vehicles", "list", params ?? {}] as const,
    detail: (id: string) => ["vehicles", "detail", id] as const,
    telematics: (id: string) => ["vehicles", id, "telematics"] as const,
  },

  accidents: {
    all: ["accidents"] as const,
    list: (params?: ListParams) => ["accidents", "list", params ?? {}] as const,
    detail: (id: string) => ["accidents", "detail", id] as const,
  },

  alerts: {
    all: ["alerts"] as const,
    list: (params?: ListParams) => ["alerts", "list", params ?? {}] as const,
    detail: (id: string) => ["alerts", "detail", id] as const,
    breakdown: ["alerts", "breakdown"] as const,
  },

  auditLogs: {
    all: ["audit-logs"] as const,
    list: (params?: ListParams) => ["audit-logs", "list", params ?? {}] as const,
  },

  evidence: {
    all: ["evidence"] as const,
    list: (params?: ListParams) => ["evidence", "list", params ?? {}] as const,
    detail: (id: string) => ["evidence", "detail", id] as const,
    custody: (id: string) => ["evidence", id, "custody"] as const,
  },

  entities: {
    all: ["entities"] as const,
    list: (params?: ListParams) => ["entities", "list", params ?? {}] as const,
    detail: (id: string) => ["entities", "detail", id] as const,
    graph: (scope: string) => ["entities", "graph", scope] as const,
  },

  scenarios: {
    all: ["scenarios"] as const,
    list: ["scenarios", "list"] as const,
    detail: (id: string) => ["scenarios", "detail", id] as const,
  },

  users: {
    all: ["users"] as const,
    list: (params?: ListParams) => ["users", "list", params ?? {}] as const,
    me: ["users", "me"] as const,
  },

  navCounts: ["nav-counts"] as const,
};

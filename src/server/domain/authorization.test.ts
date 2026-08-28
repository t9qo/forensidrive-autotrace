import { describe, expect, it } from "vitest";
import { isAuthorized, type AuthorizationContext } from "./authorization";

function analyst(overrides: Partial<AuthorizationContext> = {}): AuthorizationContext {
  return { actorId: "user-1", tenantId: "tenant-a", roles: ["FORENSIC_ANALYST"], active: true, investigationMemberIds: new Set(["case-1"]), ownedInvestigationIds: new Set(["case-1"]), ...overrides };
}

describe("resource-aware RBAC", () => {
  it("requires both the role permission and case membership", () => {
    expect(isAuthorized(analyst(), "evidence.upload", { tenantId: "tenant-a", investigationId: "case-1" })).toBe(true);
    expect(isAuthorized(analyst(), "evidence.upload", { tenantId: "tenant-a", investigationId: "case-2" })).toBe(false);
  });

  it("rejects cross-tenant and inactive access", () => {
    expect(isAuthorized(analyst(), "claim.read", { tenantId: "tenant-b" })).toBe(false);
    expect(isAuthorized(analyst({ active: false }), "claim.read", { tenantId: "tenant-a" })).toBe(false);
  });

  it("requires an explicit grant for highly restricted evidence", () => {
    const resource = { tenantId: "tenant-a", investigationId: "case-1", evidenceId: "evidence-1", evidenceClassification: "HIGHLY_RESTRICTED" as const };
    expect(isAuthorized(analyst(), "evidence.read", resource)).toBe(false);
    expect(isAuthorized(analyst({ restrictedEvidenceGrants: new Set(["evidence-1"]) }), "evidence.read", resource)).toBe(true);
  });

  it("reserves closing cases for managers even when an analyst can transition", () => {
    expect(isAuthorized(analyst(), "investigation.transition", { tenantId: "tenant-a", investigationId: "case-1" })).toBe(true);
    expect(isAuthorized(analyst(), "investigation.close", { tenantId: "tenant-a", investigationId: "case-1" })).toBe(false);
  });
});


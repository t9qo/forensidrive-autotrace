export const ROLES = ["ADMIN", "INVESTIGATION_MANAGER", "FORENSIC_ANALYST", "FRAUD_ANALYST", "SOC_ANALYST", "VIEWER"] as const;
export type Role = (typeof ROLES)[number];

export type Permission =
  | "claim.read" | "claim.assign"
  | "investigation.create" | "investigation.read" | "investigation.manage_members"
  | "investigation.transition" | "investigation.close" | "finding.write"
  | "evidence.read" | "evidence.upload" | "evidence.download" | "evidence.export"
  | "alert.ingest" | "alert.link"
  | "risk.generate" | "risk.override"
  | "scenario.run" | "scenario.promote" | "report.generate"
  | "user.manage" | "role.manage" | "audit.read";

const rolePermissions: Readonly<Record<Role, ReadonlySet<Permission>>> = {
  ADMIN: new Set<Permission>(["claim.read", "claim.assign", "investigation.create", "investigation.read", "investigation.manage_members", "investigation.transition", "investigation.close", "finding.write", "evidence.read", "evidence.upload", "evidence.download", "evidence.export", "alert.link", "risk.generate", "risk.override", "scenario.run", "scenario.promote", "report.generate", "user.manage", "role.manage", "audit.read"]),
  INVESTIGATION_MANAGER: new Set<Permission>(["claim.read", "claim.assign", "investigation.create", "investigation.read", "investigation.manage_members", "investigation.transition", "investigation.close", "finding.write", "evidence.read", "evidence.upload", "evidence.download", "evidence.export", "alert.link", "risk.generate", "risk.override", "scenario.run", "scenario.promote", "report.generate", "audit.read"]),
  FORENSIC_ANALYST: new Set<Permission>(["claim.read", "investigation.read", "investigation.manage_members", "investigation.transition", "finding.write", "evidence.read", "evidence.upload", "evidence.download", "alert.link", "risk.generate", "scenario.run", "scenario.promote", "report.generate", "audit.read"]),
  FRAUD_ANALYST: new Set<Permission>(["claim.read", "investigation.create", "investigation.read", "investigation.transition", "finding.write", "evidence.read", "evidence.download", "alert.link", "risk.generate", "scenario.run", "scenario.promote", "report.generate", "audit.read"]),
  SOC_ANALYST: new Set<Permission>(["claim.read", "investigation.read", "finding.write", "evidence.read", "evidence.upload", "evidence.download", "alert.ingest", "alert.link", "scenario.run", "audit.read"]),
  VIEWER: new Set<Permission>(["claim.read", "investigation.read", "evidence.read"]),
};

export interface AuthorizationContext {
  actorId: string;
  tenantId: string;
  roles: readonly Role[];
  active: boolean;
  investigationMemberIds?: ReadonlySet<string>;
  ownedInvestigationIds?: ReadonlySet<string>;
  restrictedEvidenceGrants?: ReadonlySet<string>;
  explicitPermissions?: ReadonlySet<Permission>;
}

export interface ResourceScope {
  tenantId: string;
  investigationId?: string;
  evidenceId?: string;
  evidenceClassification?: "INTERNAL" | "RESTRICTED" | "HIGHLY_RESTRICTED";
}

export class AuthorizationError extends Error {
  readonly status=403;
  readonly code="FORBIDDEN";
  constructor(){super("Action is not authorized");this.name="AuthorizationError";}
}

export function isAuthorized(context: AuthorizationContext, permission: Permission, resource: ResourceScope): boolean {
  if (!context.active || context.tenantId !== resource.tenantId) return false;
  const hasPermission = context.explicitPermissions?.has(permission)
    || context.roles.some((role) => rolePermissions[role].has(permission));
  if (!hasPermission) return false;

  if (permission === "investigation.close") {
    return context.roles.includes("ADMIN") || context.roles.includes("INVESTIGATION_MANAGER");
  }
  if (resource.investigationId && !context.roles.includes("ADMIN") && !context.roles.includes("INVESTIGATION_MANAGER")) {
    const isMember = context.investigationMemberIds?.has(resource.investigationId) ?? false;
    const isOwner = context.ownedInvestigationIds?.has(resource.investigationId) ?? false;
    if (!isMember && !isOwner) return false;
    if (permission === "investigation.manage_members" && !isOwner) return false;
  }
  if (resource.evidenceClassification === "HIGHLY_RESTRICTED") {
    return !!resource.evidenceId && (context.restrictedEvidenceGrants?.has(resource.evidenceId) ?? false);
  }
  return true;
}

export function assertAuthorized(context: AuthorizationContext, permission: Permission, resource: ResourceScope): void {
  if (!isAuthorized(context, permission, resource)) {
    throw new AuthorizationError();
  }
}

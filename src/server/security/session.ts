import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Database } from "../db/database";
import { repositories, type AuthUserRow } from "../db/repositories";
import { getServerConfig } from "../config";
import { consumePasswordVerificationCost, verifyPassword } from "./password";
import type { AuthorizationContext, Role } from "../domain/authorization";

export interface RequestMetadata { requestId:string; ip?:string; userAgent?:string; }
export interface AuthenticatedPrincipal { user: Omit<AuthUserRow,"passwordHash">; tokenHash:string; context:AuthorizationContext; }

function tokenHash(token:string):string { return createHash("sha256").update(`${token}:${getServerConfig().SESSION_PEPPER}`).digest("hex"); }
function safeRoles(roles:string[]):Role[] { const allowed = new Set<Role>(["ADMIN","INVESTIGATION_MANAGER","FORENSIC_ANALYST","FRAUD_ANALYST","SOC_ANALYST","VIEWER"]); return roles.filter((role):role is Role => allowed.has(role as Role)); }
function publicUser(user:AuthUserRow):Omit<AuthUserRow,"passwordHash">{return {id:user.id,tenantId:user.tenantId,email:user.email,displayName:user.displayName,active:user.active,roles:user.roles};}

export class AuthenticationService {
  constructor(private readonly db:Database) {}

  async login(email:string,password:string,metadata:RequestMetadata,tenantId?:string) {
    const repo = repositories(this.db);
    const user = await repo.users.findForAuthentication(email,tenantId);
    const passwordValid=user?.passwordHash?await verifyPassword(password,user.passwordHash):(await consumePasswordVerificationCost(password),false);
    if (!user?.active || !passwordValid) {
      throw Object.assign(new Error("Invalid email or password"), { status:401, code:"INVALID_CREDENTIALS" });
    }
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now()+getServerConfig().SESSION_TTL_HOURS*60*60*1000);
    await this.db.transaction(async (tx) => {
      const scoped = repositories(tx);
      await scoped.sessions.create(user.id,tokenHash(token),expiresAt,metadata.ip,metadata.userAgent);
      await scoped.audit.append({id:randomUUID(),tenantId:user.tenantId,actorId:user.id,action:"LOGIN",targetType:"user",targetId:user.id,requestId:metadata.requestId,ip:metadata.ip,userAgent:metadata.userAgent});
    });
    const safeUser=publicUser(user);
    return { token,tokenType:"Bearer" as const,expiresAt:expiresAt.toISOString(),user:safeUser };
  }

  async authenticate(authorization:string|undefined):Promise<AuthenticatedPrincipal> {
    const match = /^Bearer ([A-Za-z0-9_-]{40,})$/.exec(authorization ?? "");
    if (!match) throw Object.assign(new Error("Authentication required"),{status:401,code:"AUTHENTICATION_REQUIRED"});
    const digest = tokenHash(match[1]!);
    const repo = repositories(this.db);
    const session = await repo.sessions.findActive(digest);
    if (!session) throw Object.assign(new Error("Session is invalid or expired"),{status:401,code:"INVALID_SESSION"});
    const user = await repo.users.findById(session.userId);
    if (!user?.active) {
      await repo.sessions.revoke(digest);
      throw Object.assign(new Error("User is disabled"),{status:401,code:"USER_DISABLED"});
    }
    const safeUser=publicUser(user);
    return {user:safeUser,tokenHash:digest,context:{actorId:user.id,tenantId:user.tenantId,roles:safeRoles(user.roles),active:true}};
  }

  async logout(principal:AuthenticatedPrincipal,metadata:RequestMetadata):Promise<void> {
    await this.db.transaction(async (tx)=>{const repo=repositories(tx);await repo.sessions.revoke(principal.tokenHash);await repo.audit.append({id:randomUUID(),tenantId:principal.user.tenantId,actorId:principal.user.id,action:"LOGOUT",targetType:"user",targetId:principal.user.id,requestId:metadata.requestId});});
  }
}

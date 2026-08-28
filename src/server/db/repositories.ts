import type { QueryResultRow } from "pg";
import type { SqlExecutor } from "./database";
import type { CustodyEvent } from "../domain/evidence-integrity";
import type { RiskAssessmentResult, RiskEvidenceReferences, RiskFactorResult, RiskInputs } from "../domain/risk-engine";
import type { NormalizedWazuhAlert } from "../integrations/wazuh-normalizer";

export interface AuthUserRow extends QueryResultRow {
  id: string; tenantId: string; email: string; displayName: string;
  passwordHash: string | null; active: boolean; roles: string[];
}
export class UserRepository {
  constructor(private readonly db: SqlExecutor) {}
  async findForAuthentication(email: string,tenantId?:string): Promise<AuthUserRow | undefined> {
    const result = await this.db.query<AuthUserRow>(`
      SELECT u.id, u.tenant_id AS "tenantId", u.email, u.display_name AS "displayName",
             u.password_hash AS "passwordHash", u.is_active AS active,
             COALESCE(array_agg(r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
      FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id
      WHERE lower(u.email)=lower($1) AND ($2::uuid IS NULL OR u.tenant_id=$2) GROUP BY u.id`, [email,tenantId??null]);
    return result.rows.length===1?result.rows[0]:undefined;
  }
  async findById(id: string): Promise<AuthUserRow | undefined> {
    const result = await this.db.query<AuthUserRow>(`
      SELECT u.id, u.tenant_id AS "tenantId", u.email, u.display_name AS "displayName",
             NULL::text AS "passwordHash", u.is_active AS active,
             COALESCE(array_agg(r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
      FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id
      WHERE u.id=$1 GROUP BY u.id`, [id]);
    return result.rows[0];
  }
  async list(tenantId: string, limit: number, offset: number) {
    const result = await this.db.query(`SELECT id, email, display_name AS "displayName", is_active AS active, created_at AS "createdAt" FROM users WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`, [tenantId, limit, offset]);
    return result.rows;
  }
  async assignRole(tenantId: string, userId: string, roleCode: string): Promise<boolean> {
    const result = await this.db.query(`INSERT INTO user_roles(user_id, role_id) SELECT u.id, r.id FROM users u CROSS JOIN roles r WHERE u.id=$1 AND u.tenant_id=$2 AND r.code=$3 ON CONFLICT DO NOTHING RETURNING user_id`, [userId, tenantId, roleCode]);
    return result.rowCount === 1;
  }
}

export interface SessionRow extends QueryResultRow { id: string; userId: string; expiresAt: Date; }
export class SessionRepository {
  constructor(private readonly db: SqlExecutor) {}
  async create(userId: string, tokenHash: string, expiresAt: Date, ip?: string, userAgent?: string): Promise<string> {
    const result = await this.db.query<{ id: string }>(`INSERT INTO auth_sessions(user_id, token_hash, expires_at, created_ip, user_agent) VALUES ($1,$2,$3,$4,$5) RETURNING id`, [userId, tokenHash, expiresAt, ip ?? null, userAgent?.slice(0, 500) ?? null]);
    return result.rows[0]!.id;
  }
  async findActive(tokenHash: string): Promise<SessionRow | undefined> {
    const result = await this.db.query<SessionRow>(`SELECT id, user_id AS "userId", expires_at AS "expiresAt" FROM auth_sessions WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at>now()`, [tokenHash]);
    return result.rows[0];
  }
  async revoke(tokenHash: string): Promise<void> { await this.db.query(`UPDATE auth_sessions SET revoked_at=now() WHERE token_hash=$1 AND revoked_at IS NULL`, [tokenHash]); }
  async revokeAll(userId: string): Promise<void> { await this.db.query(`UPDATE auth_sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL`, [userId]); }
}

export class CatalogRepository {
  constructor(private readonly db: SqlExecutor) {}
  async listVehicles(tenantId: string, limit: number, offset: number) {
    return (await this.db.query(`SELECT id, vin, plate, make, model, model_year AS "modelYear", created_at AS "createdAt" FROM vehicles WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`, [tenantId, limit, offset])).rows;
  }
  async listAccidents(tenantId: string, limit: number, offset: number) {
    return (await this.db.query(`SELECT id, occurred_at AS "occurredAt", latitude, longitude, description, created_at AS "createdAt" FROM accidents WHERE tenant_id=$1 ORDER BY occurred_at DESC LIMIT $2 OFFSET $3`, [tenantId, limit, offset])).rows;
  }
}

export interface ClaimRow extends QueryResultRow {
  id: string; tenantId: string; claimId: string; policyId: string; vehicleId: string;
  accidentId: string | null; insuredPartyId: string; status: string; amountMinor: string;
  currency: string; assignedInvestigatorId: string | null; submittedAt: Date;
}
export class ClaimRepository {
  constructor(private readonly db: SqlExecutor) {}
  async list(tenantId: string, limit: number, offset: number): Promise<ClaimRow[]> {
    return (await this.db.query<ClaimRow>(`SELECT id, tenant_id AS "tenantId", claim_ref AS "claimId", policy_id AS "policyId", vehicle_id AS "vehicleId", accident_id AS "accidentId", insured_party_id AS "insuredPartyId", status, amount_minor AS "amountMinor", currency, assigned_investigator_id AS "assignedInvestigatorId", submitted_at AS "submittedAt" FROM claims WHERE tenant_id=$1 ORDER BY submitted_at DESC LIMIT $2 OFFSET $3`, [tenantId, limit, offset])).rows;
  }
  async find(tenantId: string, id: string): Promise<ClaimRow | undefined> {
    return (await this.db.query<ClaimRow>(`SELECT id, tenant_id AS "tenantId", claim_ref AS "claimId", policy_id AS "policyId", vehicle_id AS "vehicleId", accident_id AS "accidentId", insured_party_id AS "insuredPartyId", status, amount_minor AS "amountMinor", currency, assigned_investigator_id AS "assignedInvestigatorId", submitted_at AS "submittedAt" FROM claims WHERE tenant_id=$1 AND id=$2`, [tenantId, id])).rows[0];
  }
  async assign(tenantId:string,id:string,userId:string):Promise<boolean>{return (await this.db.query(`UPDATE claims SET assigned_investigator_id=$3,updated_at=now(),version=version+1 WHERE tenant_id=$1 AND id=$2`,[tenantId,id,userId])).rowCount===1;}
}

export interface InvestigationRow extends QueryResultRow {
  id: string; tenantId: string; caseId: string; title: string; status: string; priority: string;
  ownerId: string; linkedClaimId: string | null; linkedVehicleId: string | null; disposition: string | null;
  openedAt: Date; closedAt: Date | null; version: number; memberIds: string[];
}
export class InvestigationRepository {
  constructor(private readonly db: SqlExecutor) {}
  private readonly select = `SELECT i.id, i.tenant_id AS "tenantId", i.case_ref AS "caseId", i.title, i.status, i.priority, i.owner_id AS "ownerId", i.linked_claim_id AS "linkedClaimId", i.linked_vehicle_id AS "linkedVehicleId", i.disposition, i.opened_at AS "openedAt", i.closed_at AS "closedAt", i.version, COALESCE(array_agg(im.user_id) FILTER (WHERE im.user_id IS NOT NULL), '{}') AS "memberIds" FROM investigations i LEFT JOIN investigation_members im ON im.investigation_id=i.id`;
  async list(tenantId: string, limit: number, offset: number): Promise<InvestigationRow[]> {
    return (await this.db.query<InvestigationRow>(`${this.select} WHERE i.tenant_id=$1 GROUP BY i.id ORDER BY i.updated_at DESC LIMIT $2 OFFSET $3`, [tenantId, limit, offset])).rows;
  }
  async find(tenantId: string, id: string): Promise<InvestigationRow | undefined> {
    return (await this.db.query<InvestigationRow>(`${this.select} WHERE i.tenant_id=$1 AND i.id=$2 GROUP BY i.id`, [tenantId, id])).rows[0];
  }
  async findActiveByClaim(tenantId: string, claimId: string): Promise<InvestigationRow | undefined> {
    return (await this.db.query<InvestigationRow>(`${this.select} WHERE i.tenant_id=$1 AND i.linked_claim_id=$2 AND i.status<>'CLOSED' GROUP BY i.id`, [tenantId, claimId])).rows[0];
  }
  async create(input: { id: string; tenantId: string; caseRef: string; title: string; priority: string; ownerId: string; claimId: string; vehicleId: string }): Promise<void> {
    await this.db.query(`INSERT INTO investigations(id,tenant_id,case_ref,title,status,priority,owner_id,linked_claim_id,linked_vehicle_id) VALUES ($1,$2,$3,$4,'NEW',$5,$6,$7,$8)`, [input.id,input.tenantId,input.caseRef,input.title,input.priority,input.ownerId,input.claimId,input.vehicleId]);
    await this.addMember(input.id, input.ownerId, "OWNER", input.ownerId);
  }
  async transition(tenantId: string, id: string, expectedVersion: number, status: string, disposition?: string): Promise<boolean> {
    const result = await this.db.query(`UPDATE investigations SET status=$4, disposition=COALESCE($5,disposition), closed_at=CASE WHEN $4='CLOSED' THEN now() ELSE closed_at END, version=version+1, updated_at=now() WHERE tenant_id=$1 AND id=$2 AND version=$3`, [tenantId,id,expectedVersion,status,disposition ?? null]);
    return result.rowCount === 1;
  }
  async addMember(investigationId: string, userId: string, memberRole: string, actorId: string): Promise<void> { await this.db.query(`INSERT INTO investigation_members(investigation_id,user_id,member_role,added_by) VALUES ($1,$2,$3,$4) ON CONFLICT (investigation_id,user_id) DO UPDATE SET member_role=EXCLUDED.member_role`, [investigationId,userId,memberRole,actorId]); }
  async removeMember(investigationId: string, userId: string): Promise<void> { await this.db.query(`DELETE FROM investigation_members im USING investigations i WHERE im.investigation_id=i.id AND im.investigation_id=$1 AND im.user_id=$2 AND im.user_id<>i.owner_id`, [investigationId,userId]); }
  async addFinding(input: { id: string; investigationId: string; title: string; description: string; severity: string; confidence: string; authorId: string }): Promise<void> { await this.db.query(`INSERT INTO findings(id,investigation_id,title,description,severity,confidence,author_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [input.id,input.investigationId,input.title,input.description,input.severity,input.confidence,input.authorId]); }
  async findings(investigationId: string) { return (await this.db.query(`SELECT id,title,description,severity,confidence,provenance,author_id AS "authorId",created_at AS "createdAt" FROM findings WHERE investigation_id=$1 ORDER BY created_at DESC`, [investigationId])).rows; }
  async addNote(input: { id: string; investigationId: string; authorId: string; body: string; pinned: boolean }): Promise<void> { await this.db.query(`INSERT INTO notes(id,investigation_id,author_id,body,pinned) VALUES ($1,$2,$3,$4,$5)`, [input.id,input.investigationId,input.authorId,input.body,input.pinned]); }
  async notes(investigationId: string) { return (await this.db.query(`SELECT id,author_id AS "authorId",body,pinned,created_at AS "createdAt",updated_at AS "updatedAt" FROM notes WHERE investigation_id=$1 ORDER BY pinned DESC,created_at DESC`, [investigationId])).rows; }
}

export interface EvidenceRow extends QueryResultRow { id: string; tenantId: string; evidenceId: string; investigationId: string; originalFilename: string; declaredMimeType: string; source: string; acquiredBy: string; acquisitionTimestamp: Date; integrityStatus: string; classification: string; versionId: string | null; sizeBytes: string | null; sha256: string | null; detectedMimeType: string | null; storageObjectKey: string | null; }
export class EvidenceRepository {
  constructor(private readonly db: SqlExecutor) {}
  private readonly select = `SELECT e.id,e.tenant_id AS "tenantId",e.evidence_ref AS "evidenceId",e.investigation_id AS "investigationId",e.original_filename AS "originalFilename",e.declared_mime_type AS "declaredMimeType",e.source,e.acquired_by AS "acquiredBy",e.acquisition_timestamp AS "acquisitionTimestamp",e.integrity_status AS "integrityStatus",e.classification,ev.id AS "versionId",ev.size_bytes AS "sizeBytes",ev.sha256,ev.detected_mime_type AS "detectedMimeType",ev.storage_object_key AS "storageObjectKey" FROM evidence e LEFT JOIN LATERAL (SELECT * FROM evidence_versions v WHERE v.evidence_id=e.id ORDER BY version_no DESC LIMIT 1) ev ON true`;
  async list(tenantId: string, limit: number, offset: number) { return (await this.db.query<EvidenceRow>(`${this.select} WHERE e.tenant_id=$1 ORDER BY e.created_at DESC LIMIT $2 OFFSET $3`, [tenantId,limit,offset])).rows; }
  async find(tenantId: string, id: string) { return (await this.db.query<EvidenceRow>(`${this.select} WHERE e.tenant_id=$1 AND e.id=$2`, [tenantId,id])).rows[0]; }
  async create(input: { id:string;tenantId:string;evidenceRef:string;investigationId:string;filename:string;mimeType:string;source:string;acquiredBy:string;acquiredAt:string;classification:string }): Promise<void> { await this.db.query(`INSERT INTO evidence(id,tenant_id,evidence_ref,investigation_id,original_filename,declared_mime_type,source,acquired_by,acquisition_timestamp,classification) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [input.id,input.tenantId,input.evidenceRef,input.investigationId,input.filename,input.mimeType,input.source,input.acquiredBy,input.acquiredAt,input.classification]); }
  async addVersion(input: { id:string;evidenceId:string;sizeBytes:number;sha256:string;detectedMimeType:string;storageProvider:string;storageKey:string;createdBy:string }): Promise<void> { await this.db.query(`INSERT INTO evidence_versions(id,evidence_id,version_no,size_bytes,sha256,detected_mime_type,storage_provider,storage_object_key,created_by) VALUES ($1,$2,1,$3,$4,$5,$6,$7,$8)`, [input.id,input.evidenceId,input.sizeBytes,input.sha256,input.detectedMimeType,input.storageProvider,input.storageKey,input.createdBy]); await this.db.query(`UPDATE evidence SET integrity_status='VERIFIED' WHERE id=$1`, [input.evidenceId]); }
  async setIntegrity(id:string,status:"VERIFIED"|"FAILED"):Promise<void>{await this.db.query(`UPDATE evidence SET integrity_status=$2 WHERE id=$1`,[id,status]);}
  async appendCustody(event: CustodyEvent, versionId?: string): Promise<void> { await this.db.query(`INSERT INTO chain_of_custody_events(id,evidence_id,evidence_version_id,action,actor_id,occurred_at,request_id,purpose,hash_at_checkpoint,previous_event_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10,(SELECT id FROM chain_of_custody_events WHERE evidence_id=$2 ORDER BY occurred_at DESC,id DESC LIMIT 1)))`, [event.id,event.evidenceId,versionId ?? null,event.action,event.actorId,event.occurredAt,event.requestId,event.purpose ?? null,event.hashAtCheckpoint ?? null,event.previousEventId ?? null]); }
  async custody(evidenceId: string) { return (await this.db.query(`SELECT id,action,actor_id AS "actorId",occurred_at AS "occurredAt",request_id AS "requestId",purpose,hash_at_checkpoint AS "hashAtCheckpoint",previous_event_id AS "previousEventId" FROM chain_of_custody_events WHERE evidence_id=$1 ORDER BY occurred_at,id`, [evidenceId])).rows; }
  async hasAccessGrant(evidenceId:string,userId:string):Promise<boolean> { return !!(await this.db.query(`SELECT 1 FROM evidence_access_grants WHERE evidence_id=$1 AND user_id=$2 AND (expires_at IS NULL OR expires_at>now())`,[evidenceId,userId])).rowCount; }
}

export class WazuhAlertRepository {
  constructor(private readonly db: SqlExecutor) {}
  async upsert(tenantId: string, alert: NormalizedWazuhAlert): Promise<string> {
    const result = await this.db.query<{ id:string }>(`INSERT INTO wazuh_alerts(tenant_id,source_instance_id,source_alert_id,observed_at,rule_id,rule_level,rule_description,rule_groups,severity,agent_id,agent_name,agent_ip,location,decoder,mitre,raw_metadata,normalizer_version) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT(tenant_id,source_instance_id,source_alert_id) DO UPDATE SET ingested_at=now() RETURNING id`, [tenantId,alert.sourceInstanceId,alert.sourceAlertId,alert.timestamp,alert.ruleId,alert.ruleLevel,alert.ruleDescription,alert.ruleGroups,alert.severity,alert.agent.id,alert.agent.name,alert.agent.ip ?? null,alert.location ?? null,alert.decoder ?? null,alert.mitre ? JSON.stringify(alert.mitre) : null,JSON.stringify(alert.rawMetadata),alert.normalizerVersion]);
    return result.rows[0]!.id;
  }
  async list(tenantId: string, limit: number, offset: number) { return (await this.db.query(`SELECT id,source_alert_id AS "sourceAlertId",rule_id AS "ruleId",rule_level AS "ruleLevel",severity,rule_description AS "ruleDescription",rule_groups AS "ruleGroups",jsonb_build_object('id',agent_id,'name',agent_name,'ip',agent_ip) AS agent,observed_at AS timestamp,location,normalizer_version AS "normalizerVersion",raw_metadata AS "rawMetadata" FROM wazuh_alerts WHERE tenant_id=$1 ORDER BY observed_at DESC LIMIT $2 OFFSET $3`, [tenantId,limit,offset])).rows; }
  async link(investigationId: string, alertId: string, actorId: string): Promise<void> { await this.db.query(`INSERT INTO investigation_alerts(investigation_id,alert_id,linked_by) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [investigationId,alertId,actorId]); }
}

export class RiskRepository {
  constructor(private readonly db: SqlExecutor) {}
  async create(input: { id:string;tenantId:string;claimId:string;result:RiskAssessmentResult;inputDigest:string;actorId:string }): Promise<void> {
    await this.db.query(`INSERT INTO risk_assessments(id,tenant_id,claim_id,score,risk_level,baseline,raw_total,model_or_rule_version,input_digest,provenance,generated_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [input.id,input.tenantId,input.claimId,input.result.score,input.result.riskLevel,input.result.baseline,input.result.rawTotal,input.result.modelOrRuleVersion,input.inputDigest,input.result.provenance,input.actorId]);
    for (const factor of input.result.factors) await this.addFactor(input.id, factor);
  }
  private async addFactor(assessmentId: string, factor: RiskFactorResult) { await this.db.query(`INSERT INTO risk_factors(assessment_id,factor_type,description,weight,source,confidence,evidence_references) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [assessmentId,factor.factorType,factor.description,factor.weight,factor.source,factor.confidence,JSON.stringify(factor.references)]); }
  async latest(claimId: string) { const result = await this.db.query(`SELECT ra.id,ra.score,ra.risk_level AS "riskLevel",ra.baseline,ra.raw_total AS "rawTotal",ra.model_or_rule_version AS "modelOrRuleVersion",ra.provenance,ra.generated_at AS "generatedAt",COALESCE(jsonb_agg(jsonb_build_object('factorType',rf.factor_type,'description',rf.description,'weight',rf.weight,'source',rf.source,'confidence',rf.confidence,'references',rf.evidence_references) ORDER BY rf.id) FILTER (WHERE rf.id IS NOT NULL),'[]') AS factors FROM risk_assessments ra LEFT JOIN risk_factors rf ON rf.assessment_id=ra.id WHERE ra.claim_id=$1 GROUP BY ra.id ORDER BY ra.generated_at DESC LIMIT 1`, [claimId]); return result.rows[0]; }
  async sourceSnapshot(tenantId:string,claim:ClaimRow):Promise<{inputs:RiskInputs;references:RiskEvidenceReferences}>{
    const prior=await this.db.query<{id:string;claimId:string}>(`SELECT id,claim_ref AS "claimId" FROM claims WHERE tenant_id=$1 AND insured_party_id=$2 AND id<>$3 AND submitted_at>=$4::timestamptz-interval '90 days' AND submitted_at<$4 ORDER BY submitted_at DESC`,[tenantId,claim.insuredPartyId,claim.id,claim.submittedAt]);
    const alerts=await this.db.query<{id:string;sourceAlertId:string;severity:string}>(`SELECT wa.id,wa.source_alert_id AS "sourceAlertId",wa.severity FROM investigations i JOIN investigation_alerts ia ON ia.investigation_id=i.id JOIN wazuh_alerts wa ON wa.id=ia.alert_id WHERE i.tenant_id=$1 AND i.linked_claim_id=$2 ORDER BY wa.rule_level DESC,wa.observed_at DESC`,[tenantId,claim.id]);
    const evidence=await this.db.query<{id:string;evidenceId:string}>(`SELECT e.id,e.evidence_ref AS "evidenceId" FROM investigations i JOIN evidence e ON e.investigation_id=i.id WHERE i.tenant_id=$1 AND i.linked_claim_id=$2 AND e.integrity_status='FAILED' ORDER BY e.created_at DESC`,[tenantId,claim.id]);
    const critical=alerts.rows.filter(alert=>alert.severity==="CRITICAL");
    return {inputs:{priorClaimsCount:prior.rows.length,priorClaimsWindowDays:90,telematicsAnomaly:false,highestAlertSeverity:critical.length?"CRITICAL":"INFO",evidenceIntegrityFailure:evidence.rows.length>0,repairNetworkFlagged:false},references:{priorClaims:prior.rows.map(item=>({type:"CLAIM",id:item.id,label:item.claimId})),alerts:critical.map(item=>({type:"ALERT",id:item.id,label:item.sourceAlertId})),evidence:evidence.rows.map(item=>({type:"EVIDENCE",id:item.id,label:item.evidenceId}))}};
  }
}

export class TimelineRepository {
  constructor(private readonly db: SqlExecutor) {}
  async append(input: { id:string;investigationId:string;eventType:string;timestamp:string;source:string;sourceReference:string;actorId?:string;title:string;description?:string;metadata?:Record<string,unknown> }): Promise<void> { await this.db.query(`INSERT INTO investigation_events(id,investigation_id,event_type,event_timestamp,source,source_reference,actor_id,title,description,metadata) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(investigation_id,source,source_reference,event_type) DO NOTHING`, [input.id,input.investigationId,input.eventType,input.timestamp,input.source,input.sourceReference,input.actorId ?? null,input.title,input.description ?? null,JSON.stringify(input.metadata ?? {})]); }
  async list(investigationId:string,limit:number,source?:string) { return (await this.db.query(`SELECT id,event_type AS "eventType",event_timestamp AS timestamp,source,source_reference AS "sourceReference",actor_id AS "actorId",title,description,metadata FROM investigation_events WHERE investigation_id=$1 AND ($3::text IS NULL OR source=$3) ORDER BY event_timestamp,id LIMIT $2`, [investigationId,limit,source ?? null])).rows; }
  async unified(investigationId:string,limit:number,source?:string){return (await this.db.query(`
    WITH events AS (
      SELECT id,event_type AS "eventType",event_timestamp AS timestamp,source,source_reference AS "sourceReference",actor_id AS "actorId",title,description,metadata FROM investigation_events WHERE investigation_id=$1
      UNION ALL SELECT c.id,'CLAIM_SUBMITTED',c.submitted_at,'CLAIM',c.claim_ref,NULL,'Claim submitted',NULL,jsonb_build_object('status',c.status) FROM investigations i JOIN claims c ON c.id=i.linked_claim_id WHERE i.id=$1
      UNION ALL SELECT a.id,'ACCIDENT_RECORDED',a.occurred_at,'ACCIDENT',a.id::text,NULL,'Accident recorded',a.description,jsonb_build_object('latitude',a.latitude,'longitude',a.longitude) FROM investigations i JOIN claims c ON c.id=i.linked_claim_id JOIN accidents a ON a.id=c.accident_id WHERE i.id=$1
      UNION ALL SELECT e.id,'EVIDENCE_ACQUIRED',e.acquisition_timestamp,'EVIDENCE',e.evidence_ref,e.acquired_by,'Evidence acquired',e.original_filename,jsonb_build_object('integrityStatus',e.integrity_status) FROM evidence e WHERE e.investigation_id=$1
      UNION ALL SELECT ce.id,'CUSTODY_'||ce.action,ce.occurred_at,'EVIDENCE',e.evidence_ref,ce.actor_id,'Chain of custody: '||ce.action,ce.purpose,jsonb_build_object('hashAtCheckpoint',ce.hash_at_checkpoint) FROM chain_of_custody_events ce JOIN evidence e ON e.id=ce.evidence_id WHERE e.investigation_id=$1
      UNION ALL SELECT wa.id,'WAZUH_ALERT',wa.observed_at,'WAZUH',wa.source_alert_id,ia.linked_by,wa.rule_description,NULL,jsonb_build_object('ruleId',wa.rule_id,'ruleLevel',wa.rule_level,'severity',wa.severity) FROM investigation_alerts ia JOIN wazuh_alerts wa ON wa.id=ia.alert_id WHERE ia.investigation_id=$1
      UNION ALL SELECT f.id,'FINDING_ADDED',f.created_at,'FINDING',f.id::text,f.author_id,f.title,f.description,jsonb_build_object('severity',f.severity,'confidence',f.confidence) FROM findings f WHERE f.investigation_id=$1
      UNION ALL SELECT n.id,'NOTE_ADDED',n.created_at,'USER_ACTIVITY',n.id::text,n.author_id,'Investigation note added',NULL,jsonb_build_object('pinned',n.pinned) FROM notes n WHERE n.investigation_id=$1
    ) SELECT * FROM events WHERE ($3::text IS NULL OR source=$3) ORDER BY timestamp,id LIMIT $2`,[investigationId,limit,source ?? null])).rows;}
}

export class AuditRepository {
  constructor(private readonly db: SqlExecutor) {}
  async append(input:{id:string;tenantId:string;actorId?:string;action:string;targetType:string;targetId?:string;requestId:string;ip?:string;userAgent?:string;changes?:unknown[];metadata?:Record<string,unknown>}):Promise<void> { await this.db.query(`INSERT INTO audit_logs(id,tenant_id,actor_id,action,target_type,target_id,request_id,ip,user_agent,changes,metadata) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [input.id,input.tenantId,input.actorId ?? null,input.action,input.targetType,input.targetId ?? null,input.requestId,input.ip ?? null,input.userAgent?.slice(0,500) ?? null,JSON.stringify(input.changes ?? []),JSON.stringify(input.metadata ?? {})]); }
  async list(tenantId:string,targetType:string,targetId:string) { return (await this.db.query(`SELECT id,actor_id AS "actorId",action,target_type AS "targetType",target_id AS "targetId",occurred_at AS timestamp,request_id AS "requestId",changes,metadata FROM audit_logs WHERE tenant_id=$1 AND target_type=$2 AND target_id=$3 ORDER BY occurred_at DESC`, [tenantId,targetType,targetId])).rows; }
}

export class ScenarioRepository {
  constructor(private readonly db: SqlExecutor) {}
  async list(tenantId:string) { return (await this.db.query(`SELECT id,name,created_by AS "createdBy",created_at AS "createdAt" FROM scenarios WHERE tenant_id=$1 ORDER BY created_at DESC`, [tenantId])).rows; }
  async saveRun(input:{id:string;scenarioId:string;inputs:unknown;output:unknown;ruleVersion:string;actorId:string}) { await this.db.query(`INSERT INTO scenario_runs(id,scenario_id,inputs,output,rule_version,created_by) VALUES ($1,$2,$3,$4,$5,$6)`, [input.id,input.scenarioId,JSON.stringify(input.inputs),JSON.stringify(input.output),input.ruleVersion,input.actorId]); }
}

export class EntityRepository {
  constructor(private readonly db:SqlExecutor){}
  async forInvestigation(tenantId:string,investigationId:string){return (await this.db.query(`SELECT DISTINCT e.id,e.entity_type AS "entityType",e.display_name AS "displayName",e.attributes FROM entities e JOIN entity_relationships er ON er.from_entity_id=e.id OR er.to_entity_id=e.id WHERE e.tenant_id=$1 AND er.investigation_id=$2`,[tenantId,investigationId])).rows;}
}

export class ReportRepository {
  constructor(private readonly db:SqlExecutor){}
  async list(tenantId:string,limit:number,offset:number){return (await this.db.query(`SELECT r.id,r.investigation_id AS "investigationId",r.template_version AS "templateVersion",r.input_snapshot_sha256 AS "inputSnapshotSha256",r.generated_by AS "generatedBy",r.generated_at AS "generatedAt" FROM reports r JOIN investigations i ON i.id=r.investigation_id WHERE i.tenant_id=$1 ORDER BY r.generated_at DESC LIMIT $2 OFFSET $3`,[tenantId,limit,offset])).rows;}
}

export class DashboardRepository {
  constructor(private readonly db: SqlExecutor) {}
  async aggregate(tenantId:string) {
    const summary = await this.db.query<{ vehicles:string;claims:string;investigations:string;criticalAlerts:string }>(`SELECT (SELECT count(*) FROM vehicles WHERE tenant_id=$1)::text AS vehicles,(SELECT count(*) FROM claims WHERE tenant_id=$1 AND status NOT IN ('PAID','REJECTED','WITHDRAWN'))::text AS claims,(SELECT count(*) FROM investigations WHERE tenant_id=$1 AND status<>'CLOSED')::text AS investigations,(SELECT count(*) FROM wazuh_alerts WHERE tenant_id=$1 AND severity='CRITICAL')::text AS "criticalAlerts"`, [tenantId]);
    const risk = await this.db.query(`SELECT risk_level AS "riskLevel",count(*)::int AS count FROM (SELECT DISTINCT ON (claim_id) claim_id,risk_level FROM risk_assessments WHERE tenant_id=$1 AND provenance='OPERATIONAL' ORDER BY claim_id,generated_at DESC) latest GROUP BY risk_level`, [tenantId]);
    const alerts = await this.db.query(`SELECT id,source_alert_id AS "sourceAlertId",rule_id AS "ruleId",rule_level AS "ruleLevel",severity,rule_description AS "ruleDescription",observed_at AS timestamp FROM wazuh_alerts WHERE tenant_id=$1 AND severity='CRITICAL' ORDER BY observed_at DESC LIMIT 10`, [tenantId]);
    const highRisk = await this.db.query(`SELECT c.id,c.claim_ref AS "claimId",c.status,ra.score,ra.risk_level AS "riskLevel" FROM claims c JOIN LATERAL (SELECT score,risk_level FROM risk_assessments WHERE claim_id=c.id AND provenance='OPERATIONAL' ORDER BY generated_at DESC LIMIT 1) ra ON true WHERE c.tenant_id=$1 AND ra.score>=50 ORDER BY ra.score DESC LIMIT 10`, [tenantId]);
    const distribution=await this.db.query(`SELECT disposition AS type,count(*)::int AS count FROM investigations WHERE tenant_id=$1 AND disposition IS NOT NULL GROUP BY disposition ORDER BY count DESC`,[tenantId]);
    const activity = await this.db.query(`SELECT id,actor_id AS "actorId",action AS verb,target_type AS "objectType",target_id AS "objectId",action AS summary,occurred_at AS timestamp FROM audit_logs WHERE tenant_id=$1 ORDER BY occurred_at DESC LIMIT 20`, [tenantId]);
    return { summary: summary.rows[0], fraudRisk: risk.rows, criticalAlerts: alerts.rows, highRiskClaims: highRisk.rows, fraudDistribution: distribution.rows, recentActivity: activity.rows };
  }
}

export function repositories(db: SqlExecutor) {
  return { users:new UserRepository(db),sessions:new SessionRepository(db),catalog:new CatalogRepository(db),claims:new ClaimRepository(db),investigations:new InvestigationRepository(db),evidence:new EvidenceRepository(db),alerts:new WazuhAlertRepository(db),risk:new RiskRepository(db),timeline:new TimelineRepository(db),audit:new AuditRepository(db),scenarios:new ScenarioRepository(db),entities:new EntityRepository(db),reports:new ReportRepository(db),dashboard:new DashboardRepository(db) };
}

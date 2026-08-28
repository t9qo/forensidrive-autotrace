import { z } from "zod";
import { INVESTIGATION_STATUSES } from "../domain/investigation-state-machine";

const Uuid = z.string().uuid();

export const OpenInvestigationCommand = z.object({
  title: z.string().trim().min(3).max(200),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  ownerId: Uuid,
}).strict();

export const TransitionInvestigationCommand = z.object({
  toStatus: z.enum(INVESTIGATION_STATUSES),
  reason: z.string().trim().min(3).max(1000),
  disposition: z.enum(["FRAUD_CONFIRMED", "FRAUD_SUSPECTED", "NO_FRAUD", "INCONCLUSIVE"]).optional(),
}).strict();

export const CreateEvidenceUploadIntentCommand = z.object({
  originalFilename: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(3).max(127),
  sizeBytes: z.number().int().positive().max(5 * 1024 * 1024 * 1024),
  source: z.enum(["DEVICE_EXTRACTION", "CCTV", "DASHCAM", "TELEMATICS", "DOCUMENT_UPLOAD", "NETWORK_CAPTURE", "MOBILE_FORENSICS", "EXTERNAL_PARTNER", "FIELD_PHOTO"]),
  acquisitionTimestamp: z.string().datetime({ offset: true }),
}).strict();

export const EvidenceClassification=z.enum(["INTERNAL","RESTRICTED","HIGHLY_RESTRICTED"]);

export const PaginationQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(25),
}).strict();

export const LoginCommand=z.object({email:z.string().email().max(320),password:z.string().min(1).max(1024),tenantId:Uuid.optional()}).strict();
export const RiskInputsCommand=z.object({priorClaimsCount:z.number().int().nonnegative(),priorClaimsWindowDays:z.number().int().positive(),telematicsAnomaly:z.boolean(),highestAlertSeverity:z.enum(["INFO","LOW","MEDIUM","HIGH","CRITICAL"]),evidenceIntegrityFailure:z.boolean(),repairNetworkFlagged:z.boolean()}).strict();
export const MemberCommand=z.object({userId:Uuid,memberRole:z.enum(["OWNER","FORENSIC_ANALYST","FRAUD_ANALYST","SOC_ANALYST","REVIEWER"])}).strict();
export const FindingCommand=z.object({title:z.string().trim().min(3).max(200),description:z.string().trim().min(3).max(10000),severity:z.enum(["INFO","LOW","MEDIUM","HIGH","CRITICAL"]),confidence:z.enum(["LOW","MEDIUM","HIGH"])}).strict();
export const NoteCommand=z.object({body:z.string().trim().min(1).max(20000),pinned:z.boolean().default(false)}).strict();
export const WazuhIngestCommand=z.object({sourceInstanceId:z.string().trim().min(1).max(100),investigationId:Uuid.optional(),payload:z.unknown()}).strict();
export const ScenarioRunCommand=RiskInputsCommand;
export const AssignClaimCommand=z.object({investigatorId:Uuid}).strict();
export const AssignRoleCommand=z.object({role:z.enum(["ADMIN","INVESTIGATION_MANAGER","FORENSIC_ANALYST","FRAUD_ANALYST","SOC_ANALYST","VIEWER"])}).strict();
export const CreateInvestigationCommand=OpenInvestigationCommand.extend({claimId:Uuid}).strict();

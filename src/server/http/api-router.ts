import { randomUUID } from "node:crypto";
import { ZodError, type ZodType } from "zod";
import type { Database } from "../db/database";
import { BackendApplication } from "../application/backend-application";
import { AuthenticationService, type RequestMetadata } from "../security/session";
import { LocalEvidenceStore } from "../storage/local-evidence-store";
import { allowedOrigins, getServerConfig } from "../config";
import { enforceRateLimit } from "../security/rate-limiter";
import { AssignClaimCommand, AssignRoleCommand, CreateEvidenceUploadIntentCommand, CreateInvestigationCommand, EvidenceClassification, FindingCommand, LoginCommand, MemberCommand, NoteCommand, OpenInvestigationCommand, PaginationQuery, RiskInputsCommand, ScenarioRunCommand, TransitionInvestigationCommand, WazuhIngestCommand } from "./command-schemas";

function response(body:unknown,status=200,requestId?:string,headers:HeadersInit={}):Response{return new Response(status===204?null:JSON.stringify(body),{status,headers:{...(status===204?{}:{"Content-Type":"application/json"}),...(requestId?{"X-Request-ID":requestId}:{}),...headers}});}
function problem(error:unknown,requestId:string):Response{const status=typeof error==="object"&&error&&"status" in error?Number((error as {status:unknown}).status):error instanceof ZodError?400:500;const code=error instanceof ZodError?"INVALID_REQUEST":typeof error==="object"&&error&&"code" in error?String((error as {code:unknown}).code):"INTERNAL_ERROR";const detail=status>=500?"An unexpected error occurred":error instanceof Error?error.message:"Request failed";return new Response(JSON.stringify({type:`https://forensidrive/errors/${code.toLowerCase()}`,title:detail,status,code,requestId,...(error instanceof ZodError?{errors:error.issues.map(issue=>({path:issue.path.join("."),message:issue.message}))}:{})}),{status,headers:{"Content-Type":"application/problem+json","X-Request-ID":requestId}});}
async function body<T>(request:Request,schema:ZodType<T>):Promise<T>{const type=request.headers.get("content-type")??"";if(!type.includes("application/json"))throw Object.assign(new Error("Content-Type must be application/json"),{status:415,code:"UNSUPPORTED_MEDIA_TYPE"});return schema.parse(await request.json());}
function pagination(url:URL){return PaginationQuery.parse({page:url.searchParams.get("page")??undefined,pageSize:url.searchParams.get("pageSize")??undefined});}
function metadata(request:Request):RequestMetadata{const supplied=request.headers.get("x-request-id");return {requestId:supplied&&/^[0-9a-f-]{36}$/i.test(supplied)?supplied:randomUUID(),ip:(request.headers.get("x-forwarded-for")??"").split(",")[0]?.trim()||undefined,userAgent:request.headers.get("user-agent")??undefined};}
function checkOrigin(request:Request){if(["GET","HEAD","OPTIONS"].includes(request.method))return;const origin=request.headers.get("origin");const allowed=allowedOrigins();if(origin&&allowed.size>0&&!allowed.has(origin))throw Object.assign(new Error("Origin is not allowed"),{status:403,code:"ORIGIN_DENIED"});}

export async function routeApiRequest(request:Request,segments:string[],database:Database):Promise<Response>{
  const meta=metadata(request);const path=segments.join("/");const url=new URL(request.url);
  try{
    checkOrigin(request);
    const auth=new AuthenticationService(database);
    if(path==="auth/login"&&request.method==="POST"){
      const input=await body(request,LoginCommand);await enforceRateLimit(database,`login:${meta.ip??"unknown"}:${input.email.toLowerCase()}`,5,900);
      return response(await auth.login(input.email,input.password,meta,input.tenantId),200,meta.requestId,{"Cache-Control":"no-store"});
    }
    const principal=await auth.authenticate(request.headers.get("authorization")??undefined);
    if(path==="auth/me"&&request.method==="GET")return response(principal.user,200,meta.requestId,{"Cache-Control":"no-store"});
    if(path==="auth/logout"&&request.method==="POST"){await auth.logout(principal,meta);return response(null,204,meta.requestId);}
    if(["POST","PATCH","PUT","DELETE"].includes(request.method)){
      const key=request.headers.get("idempotency-key");
      if(!key||key.length<16||key.length>128)throw Object.assign(new Error("A valid Idempotency-Key is required"),{status:400,code:"IDEMPOTENCY_KEY_REQUIRED"});
    }
    const app=new BackendApplication(database,new LocalEvidenceStore(getServerConfig().EVIDENCE_STORAGE_ROOT));
    if(path==="dashboard"&&request.method==="GET")return response(await app.dashboard(principal),200,meta.requestId);
    if(path==="vehicles"&&request.method==="GET")return response(await app.vehicles(principal,pagination(url)),200,meta.requestId);
    if(path==="accidents"&&request.method==="GET")return response(await app.accidents(principal,pagination(url)),200,meta.requestId);
    if(path==="claims"&&request.method==="GET")return response(await app.claims(principal,pagination(url)),200,meta.requestId);
    if(path==="investigations"&&request.method==="GET")return response(await app.investigations(principal,pagination(url)),200,meta.requestId);
    if(path==="investigations"&&request.method==="POST"){const input=await body(request,CreateInvestigationCommand);return response(await app.openInvestigation(principal,input.claimId,input,meta),201,meta.requestId);}
    if(path==="evidence"&&request.method==="GET")return response(await app.evidenceList(principal,pagination(url)),200,meta.requestId);
    if(path==="wazuh/alerts"&&request.method==="GET")return response(await app.alerts(principal,pagination(url)),200,meta.requestId);
    if(path==="wazuh/alerts/ingest"&&request.method==="POST"){const input=await body(request,WazuhIngestCommand);return response(await app.ingestAlert(principal,input.sourceInstanceId,input.payload,input.investigationId,meta),201,meta.requestId);}
    if(path==="scenarios"&&request.method==="GET")return response(await app.scenarios(principal),200,meta.requestId);
    if(path==="reports"&&request.method==="GET")return response(await app.reports(principal,pagination(url)),200,meta.requestId);
    if(path==="users"&&request.method==="GET")return response(await app.users(principal,pagination(url)),200,meta.requestId);
    if(path==="users/me"&&request.method==="GET")return response(principal.user,200,meta.requestId);

    let match=/^claims\/([^/]+)$/.exec(path);
    if(match&&request.method==="GET")return response(await app.claim(principal,match[1]!),200,meta.requestId);
    match=/^claims\/([^/]+)\/assign$/.exec(path);
    if(match&&request.method==="POST"){const input=await body(request,AssignClaimCommand);return response(await app.assignClaim(principal,match[1]!,input.investigatorId,meta),200,meta.requestId);}
    match=/^claims\/([^/]+)\/(?:risk|risk-assessments)$/.exec(path);
    if(match&&request.method==="GET")return response(await app.latestRisk(principal,match[1]!),200,meta.requestId);
    if(match&&request.method==="POST")return response(await app.assessRisk(principal,match[1]!,meta),201,meta.requestId);
    match=/^claims\/([^/]+)\/investigation$/.exec(path);
    if(match&&request.method==="POST")return response(await app.openInvestigation(principal,match[1]!,await body(request,OpenInvestigationCommand),meta),201,meta.requestId);
    match=/^claims\/([^/]+)\/timeline$/.exec(path);
    if(match&&request.method==="GET")return response(await app.claimTimeline(principal,match[1]!,pagination(url).pageSize),200,meta.requestId);

    match=/^investigations\/([^/]+)$/.exec(path);
    if(match&&request.method==="GET")return response(await app.investigationDetail(principal,match[1]!),200,meta.requestId);
    match=/^investigations\/([^/]+)\/transitions$/.exec(path);
    if(match&&request.method==="POST"){const version=/^"(\d+)"$/.exec(request.headers.get("if-match")??"");if(!version)throw Object.assign(new Error("If-Match version is required"),{status:428,code:"VERSION_REQUIRED"});return response(await app.transition(principal,match[1]!,Number(version[1]),await body(request,TransitionInvestigationCommand),meta),200,meta.requestId);}
    match=/^investigations\/([^/]+)\/timeline$/.exec(path);
    if(match&&request.method==="GET")return response(await app.timeline(principal,match[1]!,pagination(url).pageSize,url.searchParams.get("source")??undefined),200,meta.requestId);
    match=/^investigations\/([^/]+)\/members$/.exec(path);
    if(match&&request.method==="POST"){await app.addMember(principal,match[1]!,await body(request,MemberCommand),meta);return response(null,204,meta.requestId);}
    match=/^investigations\/([^/]+)\/members\/([^/]+)$/.exec(path);
    if(match&&request.method==="DELETE"){await app.removeMember(principal,match[1]!,match[2]!,meta);return response(null,204,meta.requestId);}
    match=/^investigations\/([^/]+)\/findings$/.exec(path);
    if(match&&request.method==="GET")return response(await app.findings(principal,match[1]!),200,meta.requestId);
    if(match&&request.method==="POST")return response(await app.finding(principal,match[1]!,await body(request,FindingCommand),meta),201,meta.requestId);
    match=/^investigations\/([^/]+)\/notes$/.exec(path);
    if(match&&request.method==="GET")return response(await app.notes(principal,match[1]!),200,meta.requestId);
    if(match&&request.method==="POST"){const input=await body(request,NoteCommand);return response(await app.note(principal,match[1]!,{body:input.body,pinned:input.pinned??false},meta),201,meta.requestId);}
    match=/^investigations\/([^/]+)\/entities$/.exec(path);
    if(match&&request.method==="GET")return response(await app.entities(principal,match[1]!),200,meta.requestId);
    match=/^investigations\/([^/]+)\/audit$/.exec(path);
    if(match&&request.method==="GET")return response(await app.investigationAudit(principal,match[1]!),200,meta.requestId);
    match=/^investigations\/([^/]+)\/evidence$/.exec(path);
    if(match&&request.method==="GET")return response(await app.investigationEvidence(principal,match[1]!),200,meta.requestId);
    if(match&&request.method==="POST"){
      const form=await request.formData();const file=form.get("file");if(!(file instanceof File))throw Object.assign(new Error("file is required"),{status:400,code:"FILE_REQUIRED"});
      const validated=CreateEvidenceUploadIntentCommand.parse({originalFilename:file.name,mimeType:file.type||"application/octet-stream",sizeBytes:file.size,source:form.get("source"),acquisitionTimestamp:form.get("acquisitionTimestamp")});
      return response(await app.ingestEvidence(principal,match[1]!,{filename:validated.originalFilename,declaredMimeType:validated.mimeType,source:validated.source,acquiredAt:validated.acquisitionTimestamp,classification:EvidenceClassification.parse(form.get("classification")??"RESTRICTED"),bytes:new Uint8Array(await file.arrayBuffer())},meta),201,meta.requestId);
    }
    match=/^investigations\/([^/]+)\/alerts$/.exec(path);
    if(match&&request.method==="GET")return response(await app.investigationAlerts(principal,match[1]!),200,meta.requestId);

    match=/^evidence\/([^/]+)$/.exec(path);
    if(match&&request.method==="GET")return response(await app.evidenceDetail(principal,match[1]!,meta),200,meta.requestId);
    match=/^evidence\/([^/]+)\/verify$/.exec(path);
    if(match&&request.method==="POST")return response(await app.verifyEvidence(principal,match[1]!,meta),200,meta.requestId);
    match=/^evidence\/([^/]+)\/download$/.exec(path);
    if(match&&request.method==="GET"){const download=await app.downloadEvidence(principal,match[1]!,meta);return new Response(download.bytes as BodyInit,{headers:{"Content-Type":download.mimeType,"Content-Disposition":`attachment; filename*=UTF-8''${encodeURIComponent(download.filename)}`,"X-Request-ID":meta.requestId,"Cache-Control":"no-store"}});}
    match=/^evidence\/([^/]+)\/export$/.exec(path);
    if(match&&request.method==="POST"){const download=await app.exportEvidence(principal,match[1]!,meta);return new Response(download.bytes as BodyInit,{headers:{"Content-Type":download.mimeType,"Content-Disposition":`attachment; filename*=UTF-8''${encodeURIComponent(download.filename)}`,"X-Request-ID":meta.requestId,"Cache-Control":"no-store"}});}
    match=/^scenarios\/([^/]+)\/runs$/.exec(path);
    if(match&&request.method==="POST")return response(await app.runScenario(principal,match[1]!,await body(request,ScenarioRunCommand)),201,meta.requestId);
    match=/^users\/([^/]+)\/roles$/.exec(path);
    if(match&&request.method==="POST"){const input=await body(request,AssignRoleCommand);await app.assignRole(principal,match[1]!,input.role,meta);return response(null,204,meta.requestId);}
    throw Object.assign(new Error("Endpoint not found"),{status:404,code:"ENDPOINT_NOT_FOUND"});
  }catch(error){return problem(error,meta.requestId);}
}

import {createHash,randomUUID} from "node:crypto";
import type {Database} from "../db/database";
import {repositories} from "../db/repositories";
import type {WazuhClient} from "./wazuh-client";
import {normalizeWazuhAlert} from "./wazuh-normalizer";

export class WazuhIngestionService{
  constructor(private readonly db:Database,private readonly client:WazuhClient,private readonly sourceInstanceId:string){}
  async synchronize(tenantId:string,cursor?:string){
    const batch=await this.client.fetchAlerts(cursor);let ingested=0,failed=0;
    for(const payload of batch.items){
      try{const normalized=normalizeWazuhAlert(this.sourceInstanceId,payload);await repositories(this.db).alerts.upsert(tenantId,normalized);ingested++;}
      catch(error){failed++;const payloadDigest=createHash("sha256").update(JSON.stringify(payload)).digest("hex");await this.db.query(`INSERT INTO wazuh_ingestion_failures(id,tenant_id,source_instance_id,payload_sha256,safe_error_code) VALUES ($1,$2,$3,$4,$5)`,[randomUUID(),tenantId,this.sourceInstanceId,payloadDigest,error instanceof TypeError?"NORMALIZATION_FAILED":"INGESTION_FAILED"]);}
    }
    return {ingested,failed,nextCursor:batch.nextCursor};
  }
}


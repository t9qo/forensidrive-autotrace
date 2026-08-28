import {describe,expect,it} from "vitest";
import type {QueryResult,QueryResultRow} from "pg";
import type {Database,SqlExecutor} from "../db/database";
import {FixtureWazuhClient} from "./wazuh-client";
import {WazuhIngestionService} from "./wazuh-ingestion-service";

class RecordingDatabase implements Database{
  statements:string[]=[];
  async query<Row extends QueryResultRow=QueryResultRow>(text:string):Promise<QueryResult<Row>>{this.statements.push(text);return {command:"INSERT",rowCount:1,oid:0,fields:[],rows:text.includes("RETURNING id")?[{id:"alert-1"} as unknown as Row]:[]} as QueryResult<Row>;}
  async transaction<T>(work:(tx:SqlExecutor)=>Promise<T>){return work(this);}
}
describe("Wazuh ingestion pipeline",()=>{it("normalizes valid fixtures and records only a digest for malformed fixtures",async()=>{const db=new RecordingDatabase();const valid={id:"w1",timestamp:"2026-08-27T00:00:00Z",rule:{id:"10",level:13,description:"critical",groups:[]},agent:{id:"1",name:"agent"}};const service=new WazuhIngestionService(db,new FixtureWazuhClient([valid,{password:"must-not-persist"}]),"fixture");const result=await service.synchronize("tenant-1");expect(result).toMatchObject({ingested:1,failed:1});expect(db.statements.some(sql=>sql.includes("wazuh_ingestion_failures"))).toBe(true);expect(db.statements.join(" ")).not.toContain("must-not-persist");});});

import {describe,expect,it} from "vitest";
import type {QueryResult,QueryResultRow} from "pg";
import type {SqlExecutor} from "./database";
import {ClaimRepository,DashboardRepository,TimelineRepository,UserRepository} from "./repositories";

class Recorder implements SqlExecutor{
  calls:Array<{text:string;values:readonly unknown[]}>=[];
  async query<Row extends QueryResultRow=QueryResultRow>(text:string,values:readonly unknown[]=[]):Promise<QueryResult<Row>>{this.calls.push({text,values});return {command:"SELECT",rowCount:0,oid:0,fields:[],rows:[]} as QueryResult<Row>;}
}
describe("PostgreSQL repositories",()=>{
  it("binds hostile identifiers instead of interpolating them",async()=>{const db=new Recorder();const hostile="' OR 1=1 --";await new ClaimRepository(db).find("tenant-1",hostile);expect(db.calls[0]!.text).not.toContain(hostile);expect(db.calls[0]!.values).toEqual(["tenant-1",hostile]);});
  it("tenant-scopes user and claim reads",async()=>{const db=new Recorder();await new UserRepository(db).list("tenant-1",25,0);await new ClaimRepository(db).list("tenant-1",25,0);expect(db.calls.every(call=>call.text.includes("tenant_id=$1"))).toBe(true);});
  it("orders the unified timeline chronologically in PostgreSQL",async()=>{const db=new Recorder();await new TimelineRepository(db).unified("case-1",100);expect(db.calls[0]!.text).toMatch(/ORDER BY timestamp,id/);expect(db.calls[0]!.text).toContain("chain_of_custody_events");expect(db.calls[0]!.text).toContain("wazuh_alerts");});
  it("excludes simulations from operational dashboard risk",async()=>{const db=new Recorder();await new DashboardRepository(db).aggregate("tenant-1");expect(db.calls.some(call=>call.text.includes("provenance='OPERATIONAL'"))).toBe(true);});
});

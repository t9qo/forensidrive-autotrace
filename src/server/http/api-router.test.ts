import {describe,expect,it} from "vitest";
import type {QueryResult,QueryResultRow} from "pg";
import type {Database,SqlExecutor} from "../db/database";
import {routeApiRequest} from "./api-router";

class EmptyDatabase implements Database{
  async query<Row extends QueryResultRow=QueryResultRow>():Promise<QueryResult<Row>>{return {command:"SELECT",rowCount:0,oid:0,fields:[],rows:[]} as QueryResult<Row>;}
  async transaction<T>(work:(tx:SqlExecutor)=>Promise<T>){return work(this);}
}
describe("API router security boundary",()=>{
  it("requires authentication on protected endpoints",async()=>{const result=await routeApiRequest(new Request("http://localhost/api/v1/dashboard"),["dashboard"],new EmptyDatabase());expect(result.status).toBe(401);expect(await result.json()).toMatchObject({code:"AUTHENTICATION_REQUIRED"});});
  it("rejects non-JSON login requests before reading credentials",async()=>{const result=await routeApiRequest(new Request("http://localhost/api/v1/auth/login",{method:"POST",headers:{"content-type":"text/plain"},body:"password=secret"}),["auth","login"],new EmptyDatabase());expect(result.status).toBe(415);});
  it("returns a correlation identifier without reflecting an invalid supplied value",async()=>{const result=await routeApiRequest(new Request("http://localhost/api/v1/dashboard",{headers:{"x-request-id":"not-a-uuid"}}),["dashboard"],new EmptyDatabase());expect(result.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);});
});


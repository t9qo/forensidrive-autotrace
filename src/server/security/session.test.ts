import {beforeAll,describe,expect,it} from "vitest";
import type {QueryResult,QueryResultRow} from "pg";
import type {Database,SqlExecutor} from "../db/database";
import {AuthenticationService} from "./session";

class DisabledUserDatabase implements Database{
  revoked=false;
  async query<Row extends QueryResultRow=QueryResultRow>(text:string):Promise<QueryResult<Row>>{
    let rows:QueryResultRow[]=[];
    if(text.includes("FROM auth_sessions"))rows=[{id:"session-1",userId:"user-1",expiresAt:new Date(Date.now()+60000)}];
    else if(text.includes("FROM users u"))rows=[{id:"user-1",tenantId:"tenant-1",email:"disabled@example.com",displayName:"Disabled",passwordHash:null,active:false,roles:["VIEWER"]}];
    else if(text.includes("UPDATE auth_sessions"))this.revoked=true;
    return {command:"SELECT",rowCount:rows.length,oid:0,fields:[],rows:rows as Row[]} as QueryResult<Row>;
  }
  async transaction<T>(work:(tx:SqlExecutor)=>Promise<T>){return work(this);}
}
beforeAll(()=>{process.env.DATABASE_URL="postgresql://unused";process.env.SESSION_PEPPER="a-secure-session-pepper-with-32-chars";});
describe("session authentication",()=>{it("revokes sessions belonging to disabled users",async()=>{const db=new DisabledUserDatabase();const service=new AuthenticationService(db);await expect(service.authenticate(`Bearer ${"a".repeat(43)}`)).rejects.toMatchObject({code:"USER_DISABLED"});expect(db.revoked).toBe(true);});});


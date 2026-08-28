import {describe,expect,it} from "vitest";
import type {Pool} from "pg";
import {PostgresDatabase} from "./database";

function fakePool(log:string[]):Pool{return {connect:async()=>({query:async(text:string)=>{log.push(text);return {rows:[],rowCount:0};},release:()=>log.push("RELEASE")})} as unknown as Pool;}
describe("database transactions",()=>{
  it("commits successful multi-aggregate work",async()=>{const log:string[]=[];const db=new PostgresDatabase(fakePool(log));await db.transaction(async tx=>{await tx.query("WORK");});expect(log).toEqual(["BEGIN","WORK","COMMIT","RELEASE"]);});
  it("rolls back failed work",async()=>{const log:string[]=[];const db=new PostgresDatabase(fakePool(log));await expect(db.transaction(async()=>{throw new Error("fail");})).rejects.toThrow("fail");expect(log).toEqual(["BEGIN","ROLLBACK","RELEASE"]);});
});


import {afterEach,describe,expect,it,vi} from "vitest";
import {WazuhIndexerClient} from "./wazuh-client";

afterEach(()=>vi.unstubAllGlobals());
describe("Wazuh Indexer client",()=>{it("uses server-side credentials and search_after cursors",async()=>{let captured:RequestInit|undefined;vi.stubGlobal("fetch",async(_url:URL|string,init?:RequestInit)=>{captured=init;return new Response(JSON.stringify({hits:{hits:[{_id:"alert-1",_source:{timestamp:"2026-08-27T00:00:00Z",rule:{id:"1"}},sort:["2026-08-27T00:00:00Z","alert-1"]}]}}),{status:200,headers:{"content-type":"application/json"}});});const client=new WazuhIndexerClient({baseUrl:"https://indexer.internal:9200",username:"service",password:"server-secret"});const result=await client.fetchAlerts();expect(result.items).toHaveLength(1);expect(result.nextCursor).toBeTruthy();expect(String(captured?.body)).not.toContain("server-secret");expect((captured?.headers as Record<string,string>).Authorization).toMatch(/^Basic /);});});


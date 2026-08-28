export interface WazuhClient { fetchAlerts(cursor?:string):Promise<{items:unknown[];nextCursor?:string}>; }

export class WazuhIndexerClient implements WazuhClient {
  constructor(private readonly config:{baseUrl:string;username:string;password:string;indexPattern?:string}){}
  async fetchAlerts(cursor?:string){
    const auth=Buffer.from(`${this.config.username}:${this.config.password}`).toString("base64");
    const index=encodeURIComponent(this.config.indexPattern??"wazuh-alerts-*").replace(/%2A/gi,"*");
    const url=new URL(`/${index}/_search`,this.config.baseUrl);
    let searchAfter:unknown[]|undefined;
    if(cursor){try{searchAfter=JSON.parse(Buffer.from(cursor,"base64url").toString("utf8")) as unknown[];}catch{throw new TypeError("Invalid Wazuh cursor");}}
    const response=await fetch(url,{method:"POST",headers:{Authorization:`Basic ${auth}`,"Content-Type":"application/json"},body:JSON.stringify({size:100,sort:[{"timestamp":"asc"},{"_id":"asc"}],...(searchAfter?{search_after:searchAfter}:{})}),cache:"no-store"});
    if(!response.ok) throw new Error(`Wazuh Indexer alert request failed (${response.status})`);
    const payload=await response.json() as {hits?:{hits?:Array<{_id:string;_source?:Record<string,unknown>;sort?:unknown[]}>}};
    const hits=payload.hits?.hits??[];const items=hits.map(hit=>({...hit._source,id:typeof hit._source?.id==="string"?hit._source.id:hit._id}));const lastSort=hits.at(-1)?.sort;
    return {items,...(lastSort?{nextCursor:Buffer.from(JSON.stringify(lastSort)).toString("base64url")}:{})};
  }
}

export class HttpWazuhClient extends WazuhIndexerClient {}

export class FixtureWazuhClient implements WazuhClient {
  constructor(private readonly fixtures:unknown[]){}
  async fetchAlerts(){return {items:this.fixtures};}
}

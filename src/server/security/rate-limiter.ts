import { createHash } from "node:crypto";
import type { SqlExecutor } from "../db/database";

export async function enforceRateLimit(db:SqlExecutor,keyMaterial:string,limit:number,windowSeconds:number):Promise<void>{
  const key=createHash("sha256").update(keyMaterial).digest("hex");
  const result=await db.query<{attempts:number}>(`INSERT INTO rate_limit_buckets(bucket_key,window_started_at,attempts,expires_at) VALUES ($1,now(),1,now()+make_interval(secs=>$2::int)) ON CONFLICT(bucket_key) DO UPDATE SET attempts=CASE WHEN rate_limit_buckets.expires_at<=now() THEN 1 ELSE rate_limit_buckets.attempts+1 END,window_started_at=CASE WHEN rate_limit_buckets.expires_at<=now() THEN now() ELSE rate_limit_buckets.window_started_at END,expires_at=CASE WHEN rate_limit_buckets.expires_at<=now() THEN now()+make_interval(secs=>$2::int) ELSE rate_limit_buckets.expires_at END RETURNING attempts`,[key,windowSeconds]);
  if((result.rows[0]?.attempts??1)>limit)throw Object.assign(new Error("Too many requests"),{status:429,code:"RATE_LIMITED"});
}

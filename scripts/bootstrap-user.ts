import { randomUUID } from "node:crypto";
import { z } from "zod";
import { loadEnvConfig } from "@next/env";
import { closeDatabase, getDatabase } from "../src/server/db/database";
import { hashPassword } from "../src/server/security/password";

loadEnvConfig(process.cwd());
const input=z.object({BOOTSTRAP_TENANT_NAME:z.string().min(2),BOOTSTRAP_ADMIN_EMAIL:z.string().email(),BOOTSTRAP_ADMIN_NAME:z.string().min(2),BOOTSTRAP_ADMIN_PASSWORD:z.string().min(12)}).parse(process.env);
const database=getDatabase();
const passwordHash=await hashPassword(input.BOOTSTRAP_ADMIN_PASSWORD);
await database.transaction(async tx=>{
  const tenant=await tx.query<{id:string}>(`INSERT INTO tenants(id,name) VALUES ($1,$2) RETURNING id`,[randomUUID(),input.BOOTSTRAP_TENANT_NAME]);
  const user=await tx.query<{id:string}>(`INSERT INTO users(id,tenant_id,oidc_subject,email,display_name,is_active,password_hash,password_changed_at) VALUES ($1,$2,$3,$4,$5,true,$6,now()) RETURNING id`,[randomUUID(),tenant.rows[0]!.id,`local:${input.BOOTSTRAP_ADMIN_EMAIL.toLowerCase()}`,input.BOOTSTRAP_ADMIN_EMAIL.toLowerCase(),input.BOOTSTRAP_ADMIN_NAME,passwordHash]);
  await tx.query(`INSERT INTO user_roles(user_id,role_id) SELECT $1,id FROM roles WHERE code='ADMIN'`,[user.rows[0]!.id]);
});
console.log("Bootstrap administrator created. Clear BOOTSTRAP_ADMIN_PASSWORD from the environment now.");
await closeDatabase();

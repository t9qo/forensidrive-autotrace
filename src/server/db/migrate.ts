import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadEnvConfig } from "@next/env";
import { closeDatabase, getDatabase } from "./database";

loadEnvConfig(process.cwd());
const database = getDatabase();
await database.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
const directory = resolve(process.cwd(), "database");
const files = (await readdir(directory)).filter((file) => /^\d+.*\.sql$/.test(file)).sort();
for (const file of files) {
  const applied = await database.query<{ exists: boolean }>("SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE name=$1) AS exists", [file]);
  if (applied.rows[0]?.exists) continue;
  const sql = await readFile(resolve(directory, file), "utf8");
  await database.transaction(async (tx) => {
    await tx.query(sql);
    await tx.query("INSERT INTO schema_migrations(name) VALUES ($1)", [file]);
  });
  console.log(`Applied ${file}`);
}
await closeDatabase();

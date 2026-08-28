import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";
import { getServerConfig } from "../config";

export interface SqlExecutor {
  query<Row extends QueryResultRow = QueryResultRow>(text: string, values?: readonly unknown[]): Promise<QueryResult<Row>>;
}

export interface Database extends SqlExecutor {
  transaction<T>(work: (tx: SqlExecutor) => Promise<T>): Promise<T>;
}

export class PostgresDatabase implements Database {
  constructor(private readonly pool: Pool) {}

  query<Row extends QueryResultRow = QueryResultRow>(text: string, values: readonly unknown[] = []) {
    return this.pool.query<Row>(text, [...values]);
  }

  async transaction<T>(work: (tx: SqlExecutor) => Promise<T>): Promise<T> {
    const client: PoolClient = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work({ query: (text, values = []) => client.query(text, [...values]) });
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

declare global {
  var forensiDrivePool: Pool | undefined;
}

export function getDatabase(): Database {
  const pool = globalThis.forensiDrivePool ?? new Pool({
    connectionString: getServerConfig().DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined,
  });
  if (process.env.NODE_ENV !== "production") globalThis.forensiDrivePool = pool;
  return new PostgresDatabase(pool);
}

export async function closeDatabase(): Promise<void> {
  await globalThis.forensiDrivePool?.end();
  globalThis.forensiDrivePool = undefined;
}

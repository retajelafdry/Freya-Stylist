import { Pool } from "pg";

const globalForPg = globalThis;

const pool =
  globalForPg.__freyaPgPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl:
      process.env.NODE_ENV === "production"
        ? { rejectUnauthorized: false }
        : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.__freyaPgPool = pool;
}

export async function query(text, params = []) {
  return pool.query(text, params);
}

export default pool;
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { wordQubePool?: Pool };

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  const pool = new Pool({ connectionString });
  attachDatabasePool(pool);
  return pool;
}

export const pool = globalForDb.wordQubePool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForDb.wordQubePool = pool;
}

export const db = drizzle(pool, { schema });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_APP_URL || process.env.DATABASE_URL;
  return Boolean(url && !url.includes("your-neon"));
}

const globalForDb = globalThis as unknown as {
  __pgClient?: ReturnType<typeof postgres>;
};

export function getSqlClient() {
  const url = process.env.DATABASE_APP_URL || process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  if (!globalForDb.__pgClient) {
    globalForDb.__pgClient = postgres(url, {
      ssl: "require",
      max: 10,
      idle_timeout: 20,
      connect_timeout: 15,
    });
  }
  return globalForDb.__pgClient;
}

export function getDb() {
  return drizzle(getSqlClient(), { schema });
}

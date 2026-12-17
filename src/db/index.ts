import { AsyncLocalStorage } from "node:async_hooks";
import { sql as drizzleSql } from "drizzle-orm";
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

type DrizzleInstance = ReturnType<typeof drizzle<typeof schema>>;
type DrizzleTx = Parameters<Parameters<DrizzleInstance["transaction"]>[0]>[0];

const rlsStorage = new AsyncLocalStorage<DrizzleInstance | DrizzleTx>();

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

export function getDb(): DrizzleInstance {
  return (rlsStorage.getStore() as DrizzleInstance | undefined) ?? drizzle(getSqlClient(), { schema });
}

/**
 * Executes `fn` inside a Drizzle transaction with `app.current_user_id` set locally
 * so that `homeserve_app` RLS policies allow access to businesses owned by `userId`.
 */
export async function withDbUserContext<T>(
  userId: string | null | undefined,
  fn: () => Promise<T>
): Promise<T> {
  if (!isDatabaseConfigured()) {
    return await fn();
  }
  if (rlsStorage.getStore()) {
    return await fn();
  }
  const rootDb = drizzle(getSqlClient(), { schema });
  return await rootDb.transaction(async (txDb) => {
    await txDb.execute(
      drizzleSql`SELECT set_config('app.current_user_id', ${userId ?? ""}, true)`
    );
    return await rlsStorage.run(txDb, fn);
  });
}

/**
 * Executes `fn` inside a Drizzle transaction with `app.bypass_rls = 'on'`
 * for authenticated system cron jobs (e.g., 24h appointment reminders).
 */
export async function withDbBypassRls<T>(fn: () => Promise<T>): Promise<T> {
  if (!isDatabaseConfigured()) {
    return await fn();
  }
  if (rlsStorage.getStore()) {
    return await fn();
  }
  const rootDb = drizzle(getSqlClient(), { schema });
  return await rootDb.transaction(async (txDb) => {
    await txDb.execute(drizzleSql`SELECT set_config('app.bypass_rls', 'on', true)`);
    return await rlsStorage.run(txDb, fn);
  });
}

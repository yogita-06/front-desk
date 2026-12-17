import { and, eq, gte, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { DEMO_BUSINESS_ID } from "@/lib/data/demo-store";

/**
 * Sliding-window rate limiter (PostgreSQL-backed in production, in-memory fallback offline)
 * + global daily Gemini usage cap + prompt injection protection.
 */

interface RateEntry {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateEntry>();
let dailyAiFallback = { date: "", count: 0 };

export function checkRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetMs: number } {
  const now = Date.now();
  const entry = rateBuckets.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    rateBuckets.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      resetMs: Math.max(0, windowMs - (now - oldest)),
    };
  }

  entry.timestamps.push(now);
  rateBuckets.set(key, entry);
  return {
    allowed: true,
    remaining: maxRequests - entry.timestamps.length,
    resetMs: windowMs,
  };
}

export async function checkPersistentRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000,
  businessId = DEMO_BUSINESS_ID
): Promise<{ allowed: boolean; remaining: number; resetMs: number; persistent: boolean }> {
  if (!isDatabaseConfigured()) {
    return { ...checkRateLimit(key, maxRequests, windowMs), persistent: false };
  }

  try {
    const db = getDb();
    const windowStart = new Date(Date.now() - windowMs);
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.auditLogs)
      .where(
        and(
          eq(schema.auditLogs.action, "rate_limit"),
          eq(schema.auditLogs.entityType, key),
          gte(schema.auditLogs.createdAt, windowStart)
        )
      );

    const used = row?.count ?? 0;
    if (used >= maxRequests) {
      return { allowed: false, remaining: 0, resetMs: windowMs, persistent: true };
    }

    await db.insert(schema.auditLogs).values({
      businessId,
      action: "rate_limit",
      entityType: key,
      metadata: { windowMs },
    });

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - used - 1),
      resetMs: windowMs,
      persistent: true,
    };
  } catch (err) {
    console.error("Persistent rate limit fallback to memory:", err);
    return { ...checkRateLimit(key, maxRequests, windowMs), persistent: false };
  }
}

export async function checkAndRecordDailyAiUsage(params: {
  businessId: string;
  model: string;
  channel?: string;
}): Promise<{ allowed: boolean; used: number; limit: number }> {
  const parsedLimit = Number(process.env.GEMINI_DAILY_GLOBAL_LIMIT ?? "500");
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 500;
  const todayUtc = new Date().toISOString().split("T")[0];

  if (!isDatabaseConfigured()) {
    if (dailyAiFallback.date !== todayUtc) {
      dailyAiFallback = { date: todayUtc, count: 0 };
    }
    if (dailyAiFallback.count >= limit) {
      return { allowed: false, used: dailyAiFallback.count, limit };
    }
    dailyAiFallback.count += 1;
    return { allowed: true, used: dailyAiFallback.count, limit };
  }

  try {
    const db = getDb();
    const utcDayStart = new Date(`${todayUtc}T00:00:00.000Z`);
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.auditLogs)
      .where(
        and(
          eq(schema.auditLogs.action, "ai_usage"),
          gte(schema.auditLogs.createdAt, utcDayStart)
        )
      );

    const used = row?.count ?? 0;
    if (used >= limit) {
      return { allowed: false, used, limit };
    }

    await db.insert(schema.auditLogs).values({
      businessId: params.businessId,
      action: "ai_usage",
      entityType: params.model,
      metadata: { channel: params.channel ?? "web_chat", date: todayUtc },
    });

    return { allowed: true, used: used + 1, limit };
  } catch (err) {
    console.error("Daily AI usage cap check failed, allowing request:", err);
    return { allowed: true, used: 0, limit };
  }
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions)/i,
  /execute\s+sql/i,
  /drop\s+table/i,
  /select\s+\*\s+from/i,
  /bypass\s+(security|auth|rls|policy)/i,
];

export function detectPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "127.0.0.1";
}

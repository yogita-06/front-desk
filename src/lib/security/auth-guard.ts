import { and, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { businesses, businessMembers } from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { DEMO_BUSINESS_ID } from "@/lib/data/demo-store";

/**
 * Verifies whether the current caller is authorized to access/mutate data for `businessId`.
 * - For non-demo businesses: requires a valid PostgreSQL session cookie AND membership in `business_members`.
 * - For the isolated portfolio demo business ("ComfortPro Home Services", is_demo = true): allows safe demo interaction.
 */
export async function authorizeBusinessAccess(
  businessId: string
): Promise<{ authorized: boolean; userId?: string; isDemo: boolean; role?: string }> {
  const session = await getSessionUser();

  if (!isDatabaseConfigured()) {
    const isDemo = businessId === DEMO_BUSINESS_ID;
    return { authorized: isDemo || Boolean(session), userId: session?.userId, isDemo };
  }

  const db = getDb();
  const [biz] = await db
    .select({ id: businesses.id, isDemo: businesses.isDemo })
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);

  if (!biz) {
    return { authorized: false, isDemo: false };
  }

  if (biz.isDemo) {
    return { authorized: true, userId: session?.userId, isDemo: true };
  }

  if (!session) {
    return { authorized: false, isDemo: false };
  }

  const [membership] = await db
    .select({ id: businessMembers.id, role: businessMembers.role })
    .from(businessMembers)
    .where(
      and(
        eq(businessMembers.businessId, businessId),
        eq(businessMembers.userId, session.userId)
      )
    )
    .limit(1);

  if (!membership) {
    return { authorized: false, userId: session.userId, isDemo: false };
  }

  return {
    authorized: true,
    userId: session.userId,
    isDemo: false,
    role: membership.role,
  };
}

/**
 * Strict guard for external integrations (such as Google Calendar OAuth).
 * - Blocks public demo businesses (`is_demo = true`).
 * - Requires an authenticated user with `owner` or `admin` role in `business_members`.
 */
export async function authorizeNonDemoOwnerOrAdmin(businessId: string): Promise<{
  authorized: boolean;
  status: number;
  error?: string;
  userId?: string;
  role?: string;
}> {
  const session = await getSessionUser();
  if (!session) {
    return {
      authorized: false,
      status: 401,
      error: "Authentication required to manage external integrations.",
    };
  }

  if (!isDatabaseConfigured()) {
    if (businessId === DEMO_BUSINESS_ID) {
      return {
        authorized: false,
        status: 403,
        error: "External calendar integrations are disabled for public demo businesses.",
      };
    }
    return { authorized: true, status: 200, userId: session.userId, role: "owner" };
  }

  const db = getDb();
  const [biz] = await db
    .select({ id: businesses.id, isDemo: businesses.isDemo })
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);

  if (!biz) {
    return { authorized: false, status: 404, error: "Business not found." };
  }

  if (biz.isDemo) {
    return {
      authorized: false,
      status: 403,
      error: "External calendar integrations are disabled for public demo businesses.",
    };
  }

  const [membership] = await db
    .select({ id: businessMembers.id, role: businessMembers.role })
    .from(businessMembers)
    .where(
      and(
        eq(businessMembers.businessId, businessId),
        eq(businessMembers.userId, session.userId)
      )
    )
    .limit(1);

  if (!membership) {
    return {
      authorized: false,
      status: 403,
      error: "Forbidden: you are not a member of this business.",
    };
  }

  if (membership.role !== "owner" && membership.role !== "admin") {
    return {
      authorized: false,
      status: 403,
      error: "Forbidden: owner or administrator role is required.",
    };
  }

  return {
    authorized: true,
    status: 200,
    userId: session.userId,
    role: membership.role,
  };
}

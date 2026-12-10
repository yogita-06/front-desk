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
): Promise<{ authorized: boolean; userId?: string; isDemo: boolean }> {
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
    .select({ id: businessMembers.id })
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

  return { authorized: true, userId: session.userId, isDemo: false };
}

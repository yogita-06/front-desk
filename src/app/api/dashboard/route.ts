import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb, isDatabaseConfigured, withDbUserContext } from "@/db";
import * as schema from "@/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import {
  DEMO_BUSINESS_ID,
  getAppointments,
  getBusinessBySlugOrId,
  getBusinessHours,
  getConversations,
  getDashboardMetrics,
  getFollowUps,
  getIntegrations,
  getKnowledgeBaseForBusiness,
  getLeads,
  getNotifications,
  getServicesForBusiness,
  updateBusinessSettings,
} from "@/lib/data/repository";
import { authorizeBusinessAccess } from "@/lib/security/auth-guard";
import { businessSettingsSchema } from "@/lib/validation/schemas";

async function resolveDefaultBusinessId(): Promise<string> {
  if (!isDatabaseConfigured()) return DEMO_BUSINESS_ID;
  const session = await getSessionUser();
  if (!session) return DEMO_BUSINESS_ID;
  const db = getDb();
  const rows = await db
    .select({
      businessId: schema.businessMembers.businessId,
      isDemo: schema.businesses.isDemo,
    })
    .from(schema.businessMembers)
    .innerJoin(
      schema.businesses,
      eq(schema.businesses.id, schema.businessMembers.businessId)
    )
    .where(eq(schema.businessMembers.userId, session.userId));
  if (rows.length === 0) return DEMO_BUSINESS_ID;
  const nonDemo = rows.find((r) => !r.isDemo);
  return nonDemo ? nonDemo.businessId : rows[0].businessId;
}

export async function GET(req: NextRequest) {
  const sessionUser = await getSessionUser();
  return await withDbUserContext(sessionUser?.userId, async () => {
    const { searchParams } = new URL(req.url);
    const businessId =
      searchParams.get("businessId") ?? (await resolveDefaultBusinessId());

    const auth = await authorizeBusinessAccess(businessId);
    if (!auth.authorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let availableBusinesses: Array<{
      id: string;
      name: string;
      slug: string;
      is_demo: boolean;
      role: string;
    }> = [];

    if (isDatabaseConfigured() && sessionUser) {
      const db = getDb();
      const rows = await db
        .select({
          id: schema.businesses.id,
          name: schema.businesses.name,
          slug: schema.businesses.slug,
          is_demo: schema.businesses.isDemo,
          role: schema.businessMembers.role,
        })
        .from(schema.businessMembers)
        .innerJoin(
          schema.businesses,
          eq(schema.businesses.id, schema.businessMembers.businessId)
        )
        .where(eq(schema.businessMembers.userId, sessionUser.userId));
      availableBusinesses = rows;
    }

    const [
      business,
      metrics,
      leads,
      appointments,
      conversations,
      knowledgeBase,
      notifications,
      integrations,
      followUps,
      services,
      businessHours,
    ] = await Promise.all([
      getBusinessBySlugOrId(businessId),
      getDashboardMetrics(businessId),
      getLeads(businessId),
      getAppointments(businessId),
      getConversations(businessId),
      getKnowledgeBaseForBusiness(businessId),
      getNotifications(businessId),
      getIntegrations(businessId),
      getFollowUps(businessId),
      getServicesForBusiness(businessId),
      getBusinessHours(businessId),
    ]);

    return NextResponse.json({
      user: sessionUser,
      availableBusinesses,
      business,
      metrics,
      leads,
      appointments,
      conversations,
      knowledgeBase,
      notifications,
      integrations,
      followUps,
      services,
      businessHours,
    });
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser();
    return await withDbUserContext(sessionUser?.userId, async () => {
      const body = await req.json();
      const businessId = (body.businessId as string | undefined) ?? DEMO_BUSINESS_ID;
      const auth = await authorizeBusinessAccess(businessId);
      if (!auth.authorized) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

    const parsed = businessSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await updateBusinessSettings(businessId, {
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.tagline !== undefined ? { tagline: d.tagline } : {}),
      ...(d.phone !== undefined ? { phone: d.phone } : {}),
      ...(d.email !== undefined ? { email: d.email } : {}),
      ...(d.timezone !== undefined ? { timezone: d.timezone } : {}),
      ...(d.aiReceptionistName !== undefined
        ? { ai_receptionist_name: d.aiReceptionistName }
        : {}),
      ...(d.aiTone !== undefined ? { ai_tone: d.aiTone } : {}),
      ...(d.customInstructions !== undefined
        ? { custom_instructions: d.customInstructions }
        : {}),
      ...(d.cancellationPolicy !== undefined
        ? { cancellation_policy: d.cancellationPolicy }
        : {}),
      ...(d.brandColor !== undefined ? { brand_color: d.brandColor } : {}),
      ...(d.widgetGreeting !== undefined ? { widget_greeting: d.widgetGreeting } : {}),
      ...(d.bookingBufferMinutes !== undefined
        ? { booking_buffer_minutes: d.bookingBufferMinutes }
        : {}),
      ...(d.approvedDomains !== undefined ? { approved_domains: d.approvedDomains } : {}),
      });

      return NextResponse.json({ business: updated });
    });
  } catch (err) {
    console.error("Dashboard PATCH error:", err);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}

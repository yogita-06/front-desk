import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withDbUserContext } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { DEMO_BUSINESS_ID } from "@/lib/data/demo-store";
import {
  disconnectGoogleCalendar,
  listGoogleCalendars,
  selectGoogleCalendar,
} from "@/lib/integrations/google-calendar";
import { authorizeNonDemoOwnerOrAdmin } from "@/lib/security/auth-guard";

const selectCalendarSchema = z.object({
  businessId: z.string().uuid(),
  calendarId: z.string().min(1).max(320),
  calendarSummary: z.string().max(200).optional(),
});

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  return await withDbUserContext(session?.userId, async () => {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;

    const auth = await authorizeNonDemoOwnerOrAdmin(businessId);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: auth.error ?? "Unauthorized" },
        { status: auth.status }
      );
    }

    const result = await listGoogleCalendars(businessId);
    return NextResponse.json(result);
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionUser();
    return await withDbUserContext(session?.userId, async () => {
      const body = await req.json();
      const parsed = selectCalendarSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid calendar selection", details: parsed.error.flatten() },
          { status: 400 }
        );
      }

      const auth = await authorizeNonDemoOwnerOrAdmin(parsed.data.businessId);
      if (!auth.authorized) {
        return NextResponse.json(
          { error: auth.error ?? "Unauthorized" },
          { status: auth.status }
        );
      }

      const updated = await selectGoogleCalendar(
        parsed.data.businessId,
        parsed.data.calendarId,
        parsed.data.calendarSummary
      );
      return NextResponse.json(updated);
    });
  } catch (err) {
    console.error("Select Google Calendar error:", err);
    return NextResponse.json({ error: "Failed to select calendar" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionUser();
  return await withDbUserContext(session?.userId, async () => {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;

    const auth = await authorizeNonDemoOwnerOrAdmin(businessId);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: auth.error ?? "Unauthorized" },
        { status: auth.status }
      );
    }

    const result = await disconnectGoogleCalendar(businessId);
    return NextResponse.json(result);
  });
}

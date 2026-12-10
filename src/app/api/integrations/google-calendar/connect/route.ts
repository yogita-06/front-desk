import { NextRequest, NextResponse } from "next/server";
import { DEMO_BUSINESS_ID } from "@/lib/data/demo-store";
import {
  getGoogleAuthUrl,
  isGoogleCalendarConfigured,
} from "@/lib/integrations/google-calendar";
import { authorizeBusinessAccess } from "@/lib/security/auth-guard";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;

  const auth = await authorizeBusinessAccess(businessId);
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isGoogleCalendarConfigured()) {
    return NextResponse.json(
      {
        error:
          "Google Calendar OAuth credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are not configured.",
      },
      { status: 503 }
    );
  }

  return NextResponse.redirect(getGoogleAuthUrl(businessId));
}

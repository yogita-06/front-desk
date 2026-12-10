import { NextRequest, NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { DEMO_BUSINESS_ID } from "@/lib/data/demo-store";
import { exchangeGoogleCodeForTokens } from "@/lib/integrations/google-calendar";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const businessId = searchParams.get("state") ?? DEMO_BUSINESS_ID;

  if (!code) {
    return NextResponse.redirect(
      new URL("/dashboard?calendar_error=missing_code", req.url)
    );
  }

  try {
    const tokens = await exchangeGoogleCodeForTokens(code);
    if (isDatabaseConfigured()) {
      const db = getDb();
      await db
        .insert(schema.integrations)
        .values({
          businessId,
          provider: "google_calendar",
          status: "connected",
          config: {
            calendarId: "primary",
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expires_at: Date.now() + (tokens.expires_in ?? 3600) * 1000,
          },
          lastSyncedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [schema.integrations.businessId, schema.integrations.provider],
          set: {
            status: "connected",
            config: {
              calendarId: "primary",
              access_token: tokens.access_token,
              refresh_token: tokens.refresh_token,
              expires_at: Date.now() + (tokens.expires_in ?? 3600) * 1000,
            },
            lastSyncedAt: new Date(),
          },
        });
    }
    return NextResponse.redirect(
      new URL("/dashboard?calendar_connected=1", req.url)
    );
  } catch (err) {
    console.error("Google Calendar callback error:", err);
    return NextResponse.redirect(
      new URL("/dashboard?calendar_error=oauth_failed", req.url)
    );
  }
}

import { NextResponse } from "next/server";
import { getSqlClient, isDatabaseConfigured } from "@/db";
import { isGeminiConfigured } from "@/lib/ai/gemini-receptionist";
import { isGoogleCalendarConfigured } from "@/lib/integrations/google-calendar";
import { getEmailConfigStatus } from "@/lib/integrations/email";

export async function GET() {
  let dbStatus = "unconfigured";
  if (isDatabaseConfigured()) {
    try {
      const sql = getSqlClient();
      await sql`SELECT 1`;
      dbStatus = "neon_postgresql_connected";
    } catch {
      dbStatus = "neon_postgresql_error";
    }
  }

  const emailStatus = getEmailConfigStatus();

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    demoMode: process.env.NEXT_PUBLIC_DEMO_MODE !== "false",
    services: {
      database: dbStatus,
      auth: "postgresql_session",
      gemini: isGeminiConfigured() ? "configured" : "unconfigured",
      googleCalendar: isGoogleCalendarConfigured() ? "configured" : "unconfigured",
      email: emailStatus.configured
        ? emailStatus.mode === "test"
          ? "configured_test_mode"
          : "configured_production"
        : "unconfigured",
      emailMode: emailStatus.mode,
      voiceTelephony:
        process.env.VAPI_API_KEY || process.env.RETELL_API_KEY
          ? "configured"
          : "unconfigured",
    },
  });
}

import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/ai/gemini-receptionist";
import { isGoogleCalendarConfigured } from "@/lib/integrations/google-calendar";
import { isEmailConfigured } from "@/lib/integrations/email";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    demoMode: process.env.NEXT_PUBLIC_DEMO_MODE !== "false",
    services: {
      supabase: isSupabaseServerConfigured() ? "configured" : "demo_fallback",
      gemini: isGeminiConfigured() ? "configured" : "unconfigured",
      googleCalendar: isGoogleCalendarConfigured() ? "configured" : "unconfigured",
      email: isEmailConfigured() ? "configured" : "unconfigured",
      voiceTelephony:
        process.env.VAPI_API_KEY || process.env.RETELL_API_KEY
          ? "configured"
          : "unconfigured",
    },
  });
}

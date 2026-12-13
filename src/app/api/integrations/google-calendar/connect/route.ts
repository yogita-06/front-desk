import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { withDbUserContext } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import { DEMO_BUSINESS_ID } from "@/lib/data/demo-store";
import {
  getGoogleAuthUrl,
  isGoogleCalendarConfigured,
} from "@/lib/integrations/google-calendar";
import { authorizeNonDemoOwnerOrAdmin } from "@/lib/security/auth-guard";
import { signOAuthState } from "@/lib/security/crypto";

export const OAUTH_STATE_COOKIE = "homeserve_google_oauth_state";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  return await withDbUserContext(session?.userId, async () => {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;

    const auth = await authorizeNonDemoOwnerOrAdmin(businessId);
    if (!auth.authorized || !auth.userId) {
      return NextResponse.json(
        { error: auth.error ?? "Unauthorized" },
        { status: auth.status }
      );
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

    const nonce = crypto.randomUUID();
    const signedState = await signOAuthState({
      nonce,
      userId: auth.userId,
      businessId,
    });

    const res = NextResponse.redirect(getGoogleAuthUrl(signedState));
    res.cookies.set(OAUTH_STATE_COOKIE, signedState, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600, // 10 minutes
    });
    return res;
  });
}

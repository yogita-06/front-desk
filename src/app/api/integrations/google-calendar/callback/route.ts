import { NextRequest, NextResponse } from "next/server";
import { withDbUserContext } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import {
  exchangeGoogleCodeForTokens,
  saveEncryptedGoogleTokens,
} from "@/lib/integrations/google-calendar";
import { authorizeNonDemoOwnerOrAdmin } from "@/lib/security/auth-guard";
import { verifyOAuthState } from "@/lib/security/crypto";
import { OAUTH_STATE_COOKIE } from "../connect/route";

// Single-use nonce replay guard for the current server instance
const usedOAuthNonces = new Set<string>();

function redirectWithError(req: NextRequest, errorCode: string) {
  const res = NextResponse.redirect(
    new URL(`/dashboard?calendar_error=${encodeURIComponent(errorCode)}`, req.url)
  );
  res.cookies.delete(OAUTH_STATE_COOKIE);
  return res;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const rawState = searchParams.get("state");
  const cookieState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !rawState || !cookieState) {
    return redirectWithError(req, "missing_code_or_state");
  }

  if (rawState !== cookieState) {
    return redirectWithError(req, "state_mismatch");
  }

  const verifiedState = await verifyOAuthState(rawState);
  if (!verifiedState) {
    return redirectWithError(req, "invalid_or_expired_state");
  }

  if (usedOAuthNonces.has(verifiedState.nonce)) {
    return redirectWithError(req, "replayed_state");
  }
  usedOAuthNonces.add(verifiedState.nonce);

  const session = await getSessionUser();
  return await withDbUserContext(session?.userId, async () => {
    const auth = await authorizeNonDemoOwnerOrAdmin(verifiedState.businessId);
    if (!auth.authorized || auth.userId !== verifiedState.userId) {
      return redirectWithError(req, "unauthorized_business_access");
    }

    try {
      const tokens = await exchangeGoogleCodeForTokens(code);
      await saveEncryptedGoogleTokens({
        businessId: verifiedState.businessId,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresIn: tokens.expires_in,
      });

      const res = NextResponse.redirect(
        new URL(
          `/dashboard?businessId=${encodeURIComponent(verifiedState.businessId)}&calendar_connected=1`,
          req.url
        )
      );
      res.cookies.delete(OAUTH_STATE_COOKIE);
      return res;
    } catch (err) {
      console.error("Google Calendar callback error:", err);
      return redirectWithError(req, "oauth_failed");
    }
  });
}

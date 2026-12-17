import { NextRequest, NextResponse } from "next/server";
import { runReceptionistTurn } from "@/lib/ai/gemini-receptionist";
import { getBusinessBySlugOrId, recordConversationTurn } from "@/lib/data/repository";
import {
  checkPersistentRateLimit,
  detectPromptInjection,
  getClientIp,
} from "@/lib/security/rate-limit";
import { sanitizeUserText } from "@/lib/utils";
import { chatRequestSchema } from "@/lib/validation/schemas";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rate = await checkPersistentRateLimit(`chat:${ip}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment before sending another message." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid chat request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cleanMessage = sanitizeUserText(parsed.data.message);
    if (detectPromptInjection(cleanMessage)) {
      return NextResponse.json({
        reply:
          "I'm here to help with home service inquiries, quotes, and appointment scheduling. How can I assist you with your home today?",
        aiPowered: false,
        model: "guard",
        toolsExecuted: [],
        uiHints: {},
      });
    }

    const business = await getBusinessBySlugOrId(parsed.data.businessSlug);
    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 });
    }

    if (parsed.data.channel === "embed_widget") {
      const originHeader = req.headers.get("origin");
      if (originHeader) {
        try {
          const originHost = new URL(originHeader).host.toLowerCase();
          const isLocal =
            originHost.startsWith("localhost:") ||
            originHost === "localhost" ||
            originHost.startsWith("127.0.0.1:") ||
            originHost === "127.0.0.1";
          const envOrigins = (process.env.EMBED_ALLOWED_ORIGINS ?? "")
            .split(",")
            .map((o) => o.trim().toLowerCase())
            .filter(Boolean);
          const allowedHosts = new Set([
            ...business.approved_domains.map((d) => d.toLowerCase()),
            ...envOrigins.map((o) => {
              try {
                return new URL(o).host.toLowerCase();
              } catch {
                return o;
              }
            }),
          ]);
          if (!isLocal && allowedHosts.size > 0 && !allowedHosts.has(originHost)) {
            return NextResponse.json(
              { error: "Origin not authorized for this embed widget." },
              { status: 403 }
            );
          }
        } catch {
          // Ignore malformed Origin header
        }
      }
    }

    const result = await runReceptionistTurn({
      businessSlug: business.slug,
      sessionToken: parsed.data.sessionToken,
      message: cleanMessage,
      history: parsed.data.history,
    });

    await recordConversationTurn({
      businessId: business.id,
      sessionToken: parsed.data.sessionToken,
      channel: parsed.data.channel,
      userMessage: cleanMessage,
      assistantMessage: result.reply,
      handoffRequested: result.uiHints.handoffTriggered,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("Chat API error:", err);
    return NextResponse.json(
      { error: "Unable to process chat request right now." },
      { status: 500 }
    );
  }
}

import { and, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import type { Appointment } from "@/types/domain";

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      !process.env.GOOGLE_CLIENT_ID.includes("your-google")
  );
}

export function getGoogleAuthUrl(businessId: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri:
      process.env.GOOGLE_REDIRECT_URI ??
      `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/integrations/google-calendar/callback`,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/calendar.events",
    access_type: "offline",
    prompt: "consent",
    state: businessId,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCodeForTokens(code: string): Promise<{
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri:
        process.env.GOOGLE_REDIRECT_URI ??
        `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/integrations/google-calendar/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    throw new Error(`Google token exchange failed (${res.status})`);
  }
  return (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };
}

async function getValidAccessTokenForBusiness(
  businessId: string
): Promise<string | null> {
  if (!isGoogleCalendarConfigured() || !isDatabaseConfigured()) return null;

  const db = getDb();
  const [row] = await db
    .select()
    .from(schema.integrations)
    .where(
      and(
        eq(schema.integrations.businessId, businessId),
        eq(schema.integrations.provider, "google_calendar")
      )
    )
    .limit(1);

  if (!row || row.status !== "connected") return null;

  const cfg = (row.config ?? {}) as Record<string, unknown>;
  const accessToken = typeof cfg.access_token === "string" ? cfg.access_token : null;
  const refreshToken = typeof cfg.refresh_token === "string" ? cfg.refresh_token : null;
  const expiresAt = typeof cfg.expires_at === "number" ? cfg.expires_at : 0;

  if (accessToken && Date.now() < expiresAt - 60_000) {
    return accessToken;
  }

  if (!refreshToken) return accessToken;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        grant_type: "refresh_token",
      }),
    });
    if (!res.ok) return accessToken;
    const data = (await res.json()) as { access_token: string; expires_in?: number };
    await db
      .update(schema.integrations)
      .set({
        config: {
          ...cfg,
          access_token: data.access_token,
          expires_at: Date.now() + (data.expires_in ?? 3600) * 1000,
        },
        lastSyncedAt: new Date(),
      })
      .where(eq(schema.integrations.id, row.id));
    return data.access_token;
  } catch {
    return accessToken;
  }
}

export async function syncAppointmentToGoogleCalendar(
  appointment: Appointment,
  explicitToken?: string
): Promise<{ synced: boolean; eventId?: string; reason?: string }> {
  if (!isGoogleCalendarConfigured()) {
    return {
      synced: false,
      reason: "Google Calendar OAuth credentials are not configured in .env.",
    };
  }

  const token =
    explicitToken ?? (await getValidAccessTokenForBusiness(appointment.business_id));
  if (!token) {
    return {
      synced: false,
      reason: "Business owner has not completed Google Calendar OAuth authorization.",
    };
  }

  try {
    const res = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          summary: `${appointment.service_name} — ${appointment.customer_name}`,
          location: appointment.address ?? undefined,
          description: `Confirmation: ${appointment.confirmation_code}\nPhone: ${appointment.customer_phone ?? "N/A"}\nNotes: ${appointment.notes ?? ""}`,
          start: { dateTime: appointment.start_time },
          end: { dateTime: appointment.end_time },
        }),
      }
    );

    if (!res.ok) {
      return { synced: false, reason: `Google Calendar API returned ${res.status}` };
    }

    const data = (await res.json()) as { id?: string };
    if (data.id && isDatabaseConfigured()) {
      const db = getDb();
      await db
        .update(schema.appointments)
        .set({ googleCalendarEventId: data.id })
        .where(eq(schema.appointments.id, appointment.id));
    }
    return { synced: true, eventId: data.id };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : "Calendar sync error",
    };
  }
}

export async function updateGoogleCalendarEvent(
  appointment: Appointment,
  explicitToken?: string
): Promise<{ synced: boolean; reason?: string }> {
  if (!isGoogleCalendarConfigured() || !appointment.google_calendar_event_id) {
    return { synced: false, reason: "Google Calendar event not linked or unconfigured." };
  }
  const token =
    explicitToken ?? (await getValidAccessTokenForBusiness(appointment.business_id));
  if (!token) return { synced: false, reason: "Google Calendar not authorized." };

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(
      appointment.google_calendar_event_id
    )}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        start: { dateTime: appointment.start_time },
        end: { dateTime: appointment.end_time },
      }),
    }
  );
  return { synced: res.ok, reason: res.ok ? undefined : `Status ${res.status}` };
}

export async function deleteGoogleCalendarEvent(
  appointment: Appointment,
  explicitToken?: string
): Promise<{ synced: boolean; reason?: string }> {
  if (!isGoogleCalendarConfigured() || !appointment.google_calendar_event_id) {
    return { synced: false, reason: "Google Calendar event not linked or unconfigured." };
  }
  const token =
    explicitToken ?? (await getValidAccessTokenForBusiness(appointment.business_id));
  if (!token) return { synced: false, reason: "Google Calendar not authorized." };

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(
      appointment.google_calendar_event_id
    )}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return { synced: res.ok || res.status === 404 };
}

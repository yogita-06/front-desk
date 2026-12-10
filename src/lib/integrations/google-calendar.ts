import { and, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { DEMO_BUSINESS_ID } from "@/lib/data/demo-store";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";
import type { Appointment } from "@/types/domain";

const inFlightSyncLocks = new Map<
  string,
  Promise<{ synced: boolean; eventId?: string; deduplicated?: boolean; reason?: string }>
>();

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      !process.env.GOOGLE_CLIENT_ID.includes("your-google") &&
      !process.env.GOOGLE_CLIENT_SECRET.includes("your-google")
  );
}

export function getGoogleRedirectUri(): string {
  return (
    process.env.GOOGLE_REDIRECT_URI ??
    `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/integrations/google-calendar/callback`
  );
}

export function getGoogleAuthUrl(signedState: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: getGoogleRedirectUri(),
    response_type: "code",
    scope:
      "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly",
    access_type: "offline",
    prompt: "consent",
    state: signedState,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export function toDeterministicCalendarEventId(appointmentId: string): string {
  const clean = appointmentId.replace(/[^a-f0-9]/gi, "").toLowerCase();
  // Google Calendar event IDs allow base32hex characters [0-9a-v], 5-1024 chars
  return `hs${clean || "00000"}`;
}

async function isBusinessDemo(businessId: string): Promise<boolean> {
  if (businessId === DEMO_BUSINESS_ID) return true;
  if (!isDatabaseConfigured()) return false;
  const db = getDb();
  const [biz] = await db
    .select({ isDemo: schema.businesses.isDemo })
    .from(schema.businesses)
    .where(eq(schema.businesses.id, businessId))
    .limit(1);
  return biz?.isDemo ?? true;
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
      redirect_uri: getGoogleRedirectUri(),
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

export async function saveEncryptedGoogleTokens(params: {
  businessId: string;
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (await isBusinessDemo(params.businessId)) {
    throw new Error("Cannot store Google Calendar tokens for a public demo business.");
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(schema.integrations)
    .where(
      and(
        eq(schema.integrations.businessId, params.businessId),
        eq(schema.integrations.provider, "google_calendar")
      )
    )
    .limit(1);

  const existingCfg = (existing?.config ?? {}) as Record<string, unknown>;
  const preservedRefresh =
    params.refreshToken
      ? encryptSecret(params.refreshToken)
      : typeof existingCfg.refresh_token === "string"
        ? existingCfg.refresh_token
        : undefined;

  const nextConfig: Record<string, unknown> = {
    calendarId:
      typeof existingCfg.calendarId === "string" ? existingCfg.calendarId : "primary",
    ...(typeof existingCfg.calendarSummary === "string"
      ? { calendarSummary: existingCfg.calendarSummary }
      : {}),
    access_token: encryptSecret(params.accessToken),
    ...(preservedRefresh ? { refresh_token: preservedRefresh } : {}),
    expires_at: Date.now() + (params.expiresIn ?? 3600) * 1000,
    note: "Google Calendar OAuth connected (encrypted at rest).",
  };

  await db
    .insert(schema.integrations)
    .values({
      businessId: params.businessId,
      provider: "google_calendar",
      status: "connected",
      config: nextConfig,
      lastSyncedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [schema.integrations.businessId, schema.integrations.provider],
      set: {
        status: "connected",
        config: nextConfig,
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
      },
    });
}

async function markIntegrationDisconnected(
  integrationId: string,
  existingCfg: Record<string, unknown>,
  reason: string
) {
  if (!isDatabaseConfigured()) return;
  const db = getDb();
  const { access_token: _a, refresh_token: _r, ...safeCfg } = existingCfg;
  void _a;
  void _r;
  await db
    .update(schema.integrations)
    .set({
      status: "disconnected",
      config: {
        ...safeCfg,
        note: reason,
      },
      updatedAt: new Date(),
    })
    .where(eq(schema.integrations.id, integrationId));
}

async function getValidCalendarConnection(businessId: string): Promise<{
  token: string;
  calendarId: string;
} | null> {
  if (!isGoogleCalendarConfigured() || !isDatabaseConfigured()) return null;
  if (await isBusinessDemo(businessId)) return null;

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
  const calendarId =
    typeof cfg.calendarId === "string" && cfg.calendarId ? cfg.calendarId : "primary";
  const accessToken = decryptSecret(
    typeof cfg.access_token === "string" ? cfg.access_token : null
  );
  const refreshToken = decryptSecret(
    typeof cfg.refresh_token === "string" ? cfg.refresh_token : null
  );
  const expiresAt = typeof cfg.expires_at === "number" ? cfg.expires_at : 0;

  if (accessToken && Date.now() < expiresAt - 60_000) {
    return { token: accessToken, calendarId };
  }

  if (!refreshToken) {
    if (!accessToken) {
      await markIntegrationDisconnected(
        row.id,
        cfg,
        "Access token expired and no refresh token is available."
      );
      return null;
    }
    return { token: accessToken, calendarId };
  }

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

    if (!res.ok) {
      if (res.status === 400 || res.status === 401) {
        await markIntegrationDisconnected(
          row.id,
          cfg,
          "Google Calendar authorization expired or was revoked. Please reconnect."
        );
        return null;
      }
      return accessToken ? { token: accessToken, calendarId } : null;
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    const nextRefresh = data.refresh_token
      ? encryptSecret(data.refresh_token)
      : cfg.refresh_token;

    await db
      .update(schema.integrations)
      .set({
        config: {
          ...cfg,
          access_token: encryptSecret(data.access_token),
          ...(nextRefresh ? { refresh_token: nextRefresh } : {}),
          expires_at: Date.now() + (data.expires_in ?? 3600) * 1000,
        },
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.integrations.id, row.id));

    return { token: data.access_token, calendarId };
  } catch {
    return accessToken ? { token: accessToken, calendarId } : null;
  }
}

export async function listGoogleCalendars(businessId: string): Promise<{
  connected: boolean;
  selectedCalendarId: string;
  calendars: Array<{
    id: string;
    summary: string;
    primary: boolean;
    accessRole: string;
  }>;
  reason?: string;
}> {
  if (await isBusinessDemo(businessId)) {
    return {
      connected: false,
      selectedCalendarId: "primary",
      calendars: [],
      reason: "External calendar integration is disabled for public demo businesses.",
    };
  }
  const conn = await getValidCalendarConnection(businessId);
  if (!conn) {
    return {
      connected: false,
      selectedCalendarId: "primary",
      calendars: [],
      reason: "Google Calendar is not connected.",
    };
  }

  const res = await fetch(
    "https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=writer",
    {
      headers: { Authorization: `Bearer ${conn.token}` },
    }
  );
  if (!res.ok) {
    return {
      connected: false,
      selectedCalendarId: conn.calendarId,
      calendars: [],
      reason: `Google Calendar list failed (${res.status})`,
    };
  }
  const data = (await res.json()) as {
    items?: Array<{
      id?: string;
      summary?: string;
      primary?: boolean;
      accessRole?: string;
    }>;
  };
  const calendars = (data.items ?? [])
    .filter((c) => typeof c.id === "string")
    .map((c) => ({
      id: c.id!,
      summary: c.summary ?? c.id!,
      primary: Boolean(c.primary),
      accessRole: c.accessRole ?? "writer",
    }));

  return {
    connected: true,
    selectedCalendarId: conn.calendarId,
    calendars,
  };
}

export async function selectGoogleCalendar(
  businessId: string,
  calendarId: string,
  calendarSummary?: string
): Promise<{ updated: boolean; calendarId: string }> {
  if (!isDatabaseConfigured() || (await isBusinessDemo(businessId))) {
    return { updated: false, calendarId };
  }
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
  if (!row) return { updated: false, calendarId };

  const cfg = (row.config ?? {}) as Record<string, unknown>;
  await db
    .update(schema.integrations)
    .set({
      config: {
        ...cfg,
        calendarId,
        ...(calendarSummary ? { calendarSummary } : {}),
      },
      updatedAt: new Date(),
    })
    .where(eq(schema.integrations.id, row.id));

  return { updated: true, calendarId };
}

export async function disconnectGoogleCalendar(
  businessId: string
): Promise<{ disconnected: boolean }> {
  if (!isDatabaseConfigured() || (await isBusinessDemo(businessId))) {
    return { disconnected: false };
  }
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
  if (!row) return { disconnected: true };

  const cfg = (row.config ?? {}) as Record<string, unknown>;
  const tokenToRevoke =
    decryptSecret(typeof cfg.refresh_token === "string" ? cfg.refresh_token : null) ||
    decryptSecret(typeof cfg.access_token === "string" ? cfg.access_token : null);

  if (tokenToRevoke) {
    try {
      await fetch(
        `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(tokenToRevoke)}`,
        { method: "POST" }
      );
    } catch {
      // Best-effort revocation; still clear local tokens
    }
  }

  await markIntegrationDisconnected(
    row.id,
    cfg,
    "Disconnected by business owner."
  );
  return { disconnected: true };
}

export async function syncAppointmentToGoogleCalendar(
  appointment: Appointment,
  explicitToken?: string
): Promise<{ synced: boolean; eventId?: string; deduplicated?: boolean; reason?: string }> {
  if (await isBusinessDemo(appointment.business_id)) {
    return {
      synced: false,
      reason: "External calendar sync is disabled for public demo businesses.",
    };
  }

  if (appointment.google_calendar_event_id) {
    return {
      synced: true,
      eventId: appointment.google_calendar_event_id,
      deduplicated: true,
    };
  }

  if (!isGoogleCalendarConfigured()) {
    return {
      synced: false,
      reason: "Google Calendar OAuth credentials are not configured in .env.",
    };
  }

  const existingLock = inFlightSyncLocks.get(appointment.id);
  if (existingLock) {
    return await existingLock;
  }

  const task = (async (): Promise<{
    synced: boolean;
    eventId?: string;
    deduplicated?: boolean;
    reason?: string;
  }> => {
    if (isDatabaseConfigured()) {
      const db = getDb();
      const [fresh] = await db
        .select({ googleCalendarEventId: schema.appointments.googleCalendarEventId })
        .from(schema.appointments)
        .where(eq(schema.appointments.id, appointment.id))
        .limit(1);
      if (fresh?.googleCalendarEventId) {
        return {
          synced: true,
          eventId: fresh.googleCalendarEventId,
          deduplicated: true,
        };
      }
    }

    const conn = explicitToken
      ? { token: explicitToken, calendarId: "primary" }
      : await getValidCalendarConnection(appointment.business_id);

    if (!conn) {
      return {
        synced: false,
        reason: "Business owner has not connected Google Calendar.",
      };
    }

    const deterministicId = toDeterministicCalendarEventId(appointment.id);

    try {
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
          conn.calendarId
        )}/events`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${conn.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: deterministicId,
            summary: `${appointment.service_name} — ${appointment.customer_name}`,
            location: appointment.address ?? undefined,
            description: `Confirmation: ${appointment.confirmation_code}\nPhone: ${appointment.customer_phone ?? "N/A"}\nNotes: ${appointment.notes ?? ""}`,
            start: { dateTime: appointment.start_time },
            end: { dateTime: appointment.end_time },
          }),
        }
      );

      // 409 Conflict means this deterministic event ID already exists on Google Calendar
      if (res.status === 409) {
        if (isDatabaseConfigured()) {
          const db = getDb();
          await db
            .update(schema.appointments)
            .set({ googleCalendarEventId: deterministicId })
            .where(eq(schema.appointments.id, appointment.id));
        }
        return { synced: true, eventId: deterministicId, deduplicated: true };
      }

      if (!res.ok) {
        return { synced: false, reason: `Google Calendar API returned ${res.status}` };
      }

      const data = (await res.json()) as { id?: string };
      const eventId = data.id ?? deterministicId;
      if (isDatabaseConfigured()) {
        const db = getDb();
        await db
          .update(schema.appointments)
          .set({ googleCalendarEventId: eventId })
          .where(eq(schema.appointments.id, appointment.id));
      }
      return { synced: true, eventId };
    } catch (err) {
      return {
        synced: false,
        reason: err instanceof Error ? err.message : "Calendar sync error",
      };
    }
  })();

  inFlightSyncLocks.set(appointment.id, task);
  try {
    return await task;
  } finally {
    inFlightSyncLocks.delete(appointment.id);
  }
}

export async function updateGoogleCalendarEvent(
  appointment: Appointment,
  explicitToken?: string
): Promise<{ synced: boolean; reason?: string }> {
  if (await isBusinessDemo(appointment.business_id)) {
    return {
      synced: false,
      reason: "External calendar sync is disabled for public demo businesses.",
    };
  }
  if (!isGoogleCalendarConfigured() || !appointment.google_calendar_event_id) {
    return { synced: false, reason: "Google Calendar event not linked or unconfigured." };
  }

  const conn = explicitToken
    ? { token: explicitToken, calendarId: "primary" }
    : await getValidCalendarConnection(appointment.business_id);
  if (!conn) return { synced: false, reason: "Google Calendar not authorized." };

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      conn.calendarId
    )}/events/${encodeURIComponent(appointment.google_calendar_event_id)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${conn.token}`,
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
  if (await isBusinessDemo(appointment.business_id)) {
    return {
      synced: false,
      reason: "External calendar sync is disabled for public demo businesses.",
    };
  }
  if (!isGoogleCalendarConfigured() || !appointment.google_calendar_event_id) {
    return { synced: false, reason: "Google Calendar event not linked or unconfigured." };
  }

  const conn = explicitToken
    ? { token: explicitToken, calendarId: "primary" }
    : await getValidCalendarConnection(appointment.business_id);
  if (!conn) return { synced: false, reason: "Google Calendar not authorized." };

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      conn.calendarId
    )}/events/${encodeURIComponent(appointment.google_calendar_event_id)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${conn.token}` },
    }
  );
  return { synced: res.ok || res.status === 404 };
}

import type { Appointment } from "@/types/domain";

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      !process.env.GOOGLE_CLIENT_ID.includes("your-google")
  );
}

/**
 * Synchronizes a confirmed appointment with Google Calendar when configured.
 * Gracefully no-ops with clear status when credentials are not present.
 */
export async function syncAppointmentToGoogleCalendar(
  appointment: Appointment,
  accessToken?: string
): Promise<{ synced: boolean; eventId?: string; reason?: string }> {
  if (!isGoogleCalendarConfigured()) {
    return {
      synced: false,
      reason: "Google Calendar OAuth credentials are not configured in .env.local.",
    };
  }

  if (!accessToken) {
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
          Authorization: `Bearer ${accessToken}`,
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
    return { synced: true, eventId: data.id };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : "Calendar sync error",
    };
  }
}

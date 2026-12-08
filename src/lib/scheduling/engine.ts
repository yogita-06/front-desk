import type {
  Appointment,
  Business,
  BusinessHour,
  Service,
  StaffAvailability,
  TimeSlot,
} from "@/types/domain";

/**
 * Computes available appointment slots for a given date (YYYY-MM-DD)
 * respecting business hours, service duration, buffer minutes, blocked dates/holidays,
 * and existing confirmed/pending appointments.
 */
export function computeAvailableSlots(params: {
  business: Business;
  service: Service;
  businessHours: BusinessHour[];
  staffAvailability: StaffAvailability[];
  existingAppointments: Appointment[];
  date: string; // YYYY-MM-DD
}): TimeSlot[] {
  const { business, service, businessHours, staffAvailability, existingAppointments, date } =
    params;

  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return [];

  // Determine day of week (0 = Sun .. 6 = Sat) in UTC calendar date
  const targetDateUtc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const dayOfWeek = targetDateUtc.getUTCDay();

  const hoursForDay = businessHours.find((h) => h.day_of_week === dayOfWeek);
  if (!hoursForDay || hoursForDay.is_closed) {
    return [];
  }

  // Check for full-day holiday or blocked date
  const holidayOrBlock = staffAvailability.find(
    (s) => s.blocked_date === date && s.is_holiday
  );
  if (holidayOrBlock) {
    return [];
  }

  const [openH, openM] = hoursForDay.open_time.split(":").map(Number);
  const [closeH, closeM] = hoursForDay.close_time.split(":").map(Number);

  // Convert business local open/close to UTC using timezone offset approximation
  const offsetHours = getTimezoneOffsetHours(business.timezone, targetDateUtc);
  const openUtcMs = Date.UTC(year, month - 1, day, openH - offsetHours, openM, 0, 0);
  const closeUtcMs = Date.UTC(year, month - 1, day, closeH - offsetHours, closeM, 0, 0);

  const durationMs = service.duration_minutes * 60_000;
  const bufferMs = (business.booking_buffer_minutes ?? 15) * 60_000;
  const stepMs = 60 * 60_000; // 60-minute slot intervals for clean UX

  const nowMs = Date.now();
  const activeAppointments = existingAppointments.filter(
    (a) => a.status === "confirmed" || a.status === "pending"
  );

  const slots: TimeSlot[] = [];

  for (let startMs = openUtcMs; startMs + durationMs <= closeUtcMs; startMs += stepMs) {
    const endMs = startMs + durationMs;

    // Skip slots in the past (with 30-min lead time)
    if (startMs < nowMs + 30 * 60_000) {
      continue;
    }

    // Check overlap with existing appointments + buffer
    const hasConflict = activeAppointments.some((appt) => {
      const apptStart = new Date(appt.start_time).getTime() - bufferMs;
      const apptEnd = new Date(appt.end_time).getTime() + bufferMs;
      return startMs < apptEnd && endMs > apptStart;
    });

    const startIso = new Date(startMs).toISOString();
    const endIso = new Date(endMs).toISOString();

    slots.push({
      start_time: startIso,
      end_time: endIso,
      label: formatSlotLabel(startIso, business.timezone),
      available: !hasConflict,
    });
  }

  return slots;
}

export function hasAppointmentConflict(
  existingAppointments: Appointment[],
  startIso: string,
  endIso: string,
  bufferMinutes = 0,
  excludeAppointmentId?: string
): boolean {
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  const bufferMs = bufferMinutes * 60_000;

  return existingAppointments.some((appt) => {
    if (excludeAppointmentId && appt.id === excludeAppointmentId) return false;
    if (appt.status !== "confirmed" && appt.status !== "pending") return false;
    const apptStart = new Date(appt.start_time).getTime() - bufferMs;
    const apptEnd = new Date(appt.end_time).getTime() + bufferMs;
    return startMs < apptEnd && endMs > apptStart;
  });
}

function formatSlotLabel(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
}

function getTimezoneOffsetHours(timeZone: string, date: Date): number {
  try {
    const utcStr = date.toLocaleString("en-US", { timeZone: "UTC" });
    const tzStr = date.toLocaleString("en-US", { timeZone });
    const diffMs = new Date(tzStr).getTime() - new Date(utcStr).getTime();
    return Math.round(diffMs / 3_600_000);
  } catch {
    return -5;
  }
}

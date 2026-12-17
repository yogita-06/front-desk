import { NextRequest, NextResponse } from "next/server";
import { withDbUserContext } from "@/db";
import { getSessionUser } from "@/lib/auth/session";
import {
  bookAppointment,
  cancelAppointment,
  DEMO_BUSINESS_ID,
  getAppointments,
  rescheduleAppointment,
} from "@/lib/data/repository";
import {
  deleteGoogleCalendarEvent,
  syncAppointmentToGoogleCalendar,
  updateGoogleCalendarEvent,
} from "@/lib/integrations/google-calendar";
import {
  sendBookingConfirmationEmail,
  sendCancellationEmail,
  sendRescheduleEmail,
} from "@/lib/integrations/email";
import { checkPersistentRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { authorizeBusinessAccess } from "@/lib/security/auth-guard";
import {
  bookAppointmentSchema,
  cancelAppointmentSchema,
  rescheduleAppointmentSchema,
} from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  return await withDbUserContext(session?.userId, async () => {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;
    const auth = await authorizeBusinessAccess(businessId);
    if (!auth.authorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const appointments = await getAppointments(businessId);
    return NextResponse.json({ appointments });
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rate = await checkPersistentRateLimit(`appointments:${ip}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many booking requests. Please wait a moment and try again." },
        { status: 429 }
      );
    }

    const session = await getSessionUser();
    return await withDbUserContext(session?.userId, async () => {
      const body = await req.json();
      const parsed = bookAppointmentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid booking payload", details: parsed.error.flatten() },
          { status: 400 }
        );
      }

      const targetBusinessId = parsed.data.businessId ?? DEMO_BUSINESS_ID;
      const result = await bookAppointment({
        businessId: targetBusinessId,
        ...parsed.data,
      });

      if (result.error || !result.appointment) {
        return NextResponse.json(
          { error: result.error ?? "Booking failed" },
          { status: 409 }
        );
      }

      const [calendarStatus, emailStatus] = await Promise.all([
        syncAppointmentToGoogleCalendar(result.appointment),
        sendBookingConfirmationEmail(result.appointment, {
          isDemo: result.appointment.business_id === DEMO_BUSINESS_ID,
        }),
      ]);

      return NextResponse.json(
        {
          appointment: result.appointment,
          integrations: { calendarStatus, emailStatus },
        },
        { status: 201 }
      );
    });
  } catch (err) {
    console.error("Book appointment error:", err);
    return NextResponse.json({ error: "Failed to book appointment" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionUser();
    return await withDbUserContext(session?.userId, async () => {
      const body = await req.json();
      const action = body.action as "reschedule" | "cancel" | undefined;
      const businessId = (body.businessId as string | undefined) ?? DEMO_BUSINESS_ID;

      const auth = await authorizeBusinessAccess(businessId);
      if (!auth.authorized) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      if (action === "cancel") {
        const parsed = cancelAppointmentSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Invalid cancellation request", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const res = await cancelAppointment({ businessId, ...parsed.data });
        if (res.error || !res.appointment) {
          return NextResponse.json({ error: res.error ?? "Not found" }, { status: 404 });
        }
        const [calendarStatus, emailStatus] = await Promise.all([
          deleteGoogleCalendarEvent(res.appointment),
          sendCancellationEmail(res.appointment, { isDemo: auth.isDemo }),
        ]);
        return NextResponse.json({
          appointment: res.appointment,
          integrations: { calendarStatus, emailStatus },
        });
      }

      const parsed = rescheduleAppointmentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid reschedule request", details: parsed.error.flatten() },
          { status: 400 }
        );
      }
      const res = await rescheduleAppointment({ businessId, ...parsed.data });
      if (res.error || !res.appointment) {
        return NextResponse.json({ error: res.error ?? "Conflict" }, { status: 409 });
      }
      const [calendarStatus, emailStatus] = await Promise.all([
        updateGoogleCalendarEvent(res.appointment),
        sendRescheduleEmail(res.appointment, { isDemo: auth.isDemo }),
      ]);
      return NextResponse.json({
        appointment: res.appointment,
        integrations: { calendarStatus, emailStatus },
      });
    });
  } catch (err) {
    console.error("Update appointment error:", err);
    return NextResponse.json({ error: "Failed to update appointment" }, { status: 500 });
  }
}

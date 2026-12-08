import { NextRequest, NextResponse } from "next/server";
import {
  bookAppointment,
  cancelAppointment,
  DEMO_BUSINESS_ID,
  getAppointments,
  rescheduleAppointment,
} from "@/lib/data/repository";
import { syncAppointmentToGoogleCalendar } from "@/lib/integrations/google-calendar";
import { sendTransactionalEmail } from "@/lib/integrations/email";
import {
  bookAppointmentSchema,
  cancelAppointmentSchema,
  rescheduleAppointmentSchema,
} from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId") ?? DEMO_BUSINESS_ID;
  const appointments = await getAppointments(businessId);
  return NextResponse.json({ appointments });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = bookAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid booking payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await bookAppointment({
      businessId: parsed.data.businessId ?? DEMO_BUSINESS_ID,
      ...parsed.data,
    });

    if (result.error || !result.appointment) {
      return NextResponse.json(
        { error: result.error ?? "Booking failed" },
        { status: 409 }
      );
    }

    // Best-effort Google Calendar & Email notifications
    const calendarStatus = await syncAppointmentToGoogleCalendar(result.appointment);
    let emailStatus: { sent: boolean; reason?: string } = { sent: false };
    if (result.appointment.customer_email) {
      emailStatus = await sendTransactionalEmail({
        to: result.appointment.customer_email,
        subject: `Appointment Confirmed (${result.appointment.confirmation_code})`,
        html: `<p>Hi ${result.appointment.customer_name},</p><p>Your <strong>${result.appointment.service_name}</strong> appointment is confirmed. Confirmation code: <strong>${result.appointment.confirmation_code}</strong>.</p>`,
      });
    }

    return NextResponse.json(
      {
        appointment: result.appointment,
        integrations: { calendarStatus, emailStatus },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Book appointment error:", err);
    return NextResponse.json({ error: "Failed to book appointment" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as "reschedule" | "cancel" | undefined;
    const businessId = (body.businessId as string | undefined) ?? DEMO_BUSINESS_ID;

    if (action === "cancel") {
      const parsed = cancelAppointmentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid cancellation request", details: parsed.error.flatten() },
          { status: 400 }
        );
      }
      const res = await cancelAppointment({ businessId, ...parsed.data });
      if (res.error) return NextResponse.json({ error: res.error }, { status: 404 });
      return NextResponse.json({ appointment: res.appointment });
    }

    const parsed = rescheduleAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reschedule request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const res = await rescheduleAppointment({ businessId, ...parsed.data });
    if (res.error) return NextResponse.json({ error: res.error }, { status: 409 });
    return NextResponse.json({ appointment: res.appointment });
  } catch (err) {
    console.error("Update appointment error:", err);
    return NextResponse.json({ error: "Failed to update appointment" }, { status: 500 });
  }
}

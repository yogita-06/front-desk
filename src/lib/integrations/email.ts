import { formatDateTimeInTz } from "@/lib/utils";
import type { Appointment } from "@/types/domain";

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY &&
      !process.env.RESEND_API_KEY.includes("your-resend")
  );
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; id?: string; reason?: string }> {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      reason: "RESEND_API_KEY is not configured in .env.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "HomeServe AI <onboarding@resend.dev>",
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: `Resend API returned ${res.status}` };
    }

    const data = (await res.json()) as { id?: string };
    return { sent: true, id: data.id };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Email delivery error",
    };
  }
}

export async function sendBookingConfirmationEmail(appointment: Appointment) {
  if (!appointment.customer_email) {
    return { sent: false, reason: "No customer email on file." };
  }
  const when = formatDateTimeInTz(appointment.start_time);
  return await sendTransactionalEmail({
    to: appointment.customer_email,
    subject: `Appointment Confirmed (${appointment.confirmation_code}) — ${appointment.service_name}`,
    html: `<div style="font-family:sans-serif;line-height:1.5"><h2>Appointment Confirmed</h2><p>Hi ${appointment.customer_name},</p><p>Your <strong>${appointment.service_name}</strong> appointment is confirmed for <strong>${when}</strong>.</p><p><strong>Confirmation Code:</strong> ${appointment.confirmation_code}</p>${appointment.address ? `<p><strong>Service Address:</strong> ${appointment.address}</p>` : ""}<p>Need to reschedule or cancel? Reply to our AI receptionist anytime with your confirmation code.</p></div>`,
  });
}

export async function sendRescheduleEmail(appointment: Appointment) {
  if (!appointment.customer_email) {
    return { sent: false, reason: "No customer email on file." };
  }
  const when = formatDateTimeInTz(appointment.start_time);
  return await sendTransactionalEmail({
    to: appointment.customer_email,
    subject: `Appointment Rescheduled (${appointment.confirmation_code})`,
    html: `<div style="font-family:sans-serif;line-height:1.5"><h2>Appointment Rescheduled</h2><p>Hi ${appointment.customer_name},</p><p>Your <strong>${appointment.service_name}</strong> appointment (${appointment.confirmation_code}) has been moved to <strong>${when}</strong>.</p></div>`,
  });
}

export async function sendCancellationEmail(appointment: Appointment) {
  if (!appointment.customer_email) {
    return { sent: false, reason: "No customer email on file." };
  }
  return await sendTransactionalEmail({
    to: appointment.customer_email,
    subject: `Appointment Cancelled (${appointment.confirmation_code})`,
    html: `<div style="font-family:sans-serif;line-height:1.5"><h2>Appointment Cancelled</h2><p>Hi ${appointment.customer_name},</p><p>Your <strong>${appointment.service_name}</strong> appointment (${appointment.confirmation_code}) has been cancelled.</p></div>`,
  });
}

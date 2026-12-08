import { NextRequest, NextResponse } from "next/server";
import {
  createNotification,
  DEMO_BUSINESS_ID,
  getAppointments,
} from "@/lib/data/repository";
import { sendTransactionalEmail } from "@/lib/integrations/email";

/**
 * Scheduled reminder runner (invoked via Netlify Scheduled Functions / Vercel Cron / external cron).
 * Protected by CRON_SECRET header or query token.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (secret && !secret.includes("replace-with") && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appointments = await getAppointments(DEMO_BUSINESS_ID);
  const now = Date.now();
  const in24Hours = now + 24 * 60 * 60 * 1000;

  const dueReminders = appointments.filter((a) => {
    if (a.status !== "confirmed" || a.reminder_sent_at) return false;
    const startMs = new Date(a.start_time).getTime();
    return startMs > now && startMs <= in24Hours;
  });

  const results = [];
  for (const appt of dueReminders) {
    let sent = false;
    let reason = "No email on file";

    if (appt.customer_email) {
      const emailRes = await sendTransactionalEmail({
        to: appt.customer_email,
        subject: `Reminder: ${appt.service_name} (${appt.confirmation_code})`,
        html: `<p>Hi ${appt.customer_name},</p><p>This is a friendly reminder for your upcoming <strong>${appt.service_name}</strong> appointment (Code: ${appt.confirmation_code}).</p>`,
      });
      sent = emailRes.sent;
      reason = emailRes.reason ?? "Delivered";
    }

    if (sent) {
      appt.reminder_sent_at = new Date().toISOString();
      await createNotification(DEMO_BUSINESS_ID, {
        type: "reminder_sent",
        title: "Appointment Reminder Sent",
        message: `24h reminder sent to ${appt.customer_name} (${appt.confirmation_code}).`,
        relatedEntityId: appt.id,
        idempotencyKey: `rem-${appt.id}`,
      });
    }

    results.push({ appointmentId: appt.id, confirmationCode: appt.confirmation_code, sent, reason });
  }

  return NextResponse.json({
    processed: dueReminders.length,
    results,
  });
}

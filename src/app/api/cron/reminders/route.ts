import { and, eq, gt, isNull, lte } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb, isDatabaseConfigured, withDbBypassRls } from "@/db";
import * as schema from "@/db/schema";
import { sendReminderEmail } from "@/lib/integrations/email";
import type { Appointment, AppointmentStatus } from "@/types/domain";

/**
 * Scheduled 24-hour reminder runner (Netlify Scheduled Functions / external cron).
 * Strictly protected by CRON_SECRET Bearer token before invoking withDbBypassRls.
 * Uses atomic `UPDATE ... WHERE reminder_sent_at IS NULL` claim to prevent duplicates
 * across concurrent cron executions, and clears the claim on transient failures for retry.
 */
async function handleReminders(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (!secret || secret.includes("replace-with")) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503 }
    );
  }
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      processed: 0,
      results: [],
      note: "Database is not configured; skipped reminder runner.",
    });
  }

  return await withDbBypassRls(async () => {
    const db = getDb();
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const dueRows = await db
      .select({
        appointment: schema.appointments,
        isDemo: schema.businesses.isDemo,
      })
      .from(schema.appointments)
      .innerJoin(
        schema.businesses,
        eq(schema.businesses.id, schema.appointments.businessId)
      )
      .where(
        and(
          eq(schema.businesses.isDemo, false),
          eq(schema.appointments.status, "confirmed"),
          isNull(schema.appointments.reminderSentAt),
          gt(schema.appointments.startTime, now),
          lte(schema.appointments.startTime, in24Hours)
        )
      );

    const results = [];
    for (const row of dueRows) {
      const a = row.appointment;

      // Atomic claim prevents duplicate emails if two cron runners overlap
      const [claimed] = await db
        .update(schema.appointments)
        .set({ reminderSentAt: new Date() })
        .where(
          and(
            eq(schema.appointments.id, a.id),
            isNull(schema.appointments.reminderSentAt)
          )
        )
        .returning({ id: schema.appointments.id });

      if (!claimed) {
        continue;
      }

      const mapped: Appointment = {
        id: a.id,
        business_id: a.businessId,
        customer_id: a.customerId,
        lead_id: a.leadId,
        service_id: a.serviceId,
        confirmation_code: a.confirmationCode,
        customer_name: a.customerName,
        customer_email: a.customerEmail,
        customer_phone: a.customerPhone,
        service_name: a.serviceName,
        address: a.address,
        notes: a.notes,
        assigned_staff: a.assignedStaff,
        start_time: a.startTime.toISOString(),
        end_time: a.endTime.toISOString(),
        status: a.status as AppointmentStatus,
        google_calendar_event_id: a.googleCalendarEventId,
        reminder_sent_at: null,
        created_at: a.createdAt.toISOString(),
        updated_at: a.updatedAt.toISOString(),
      };

      const emailRes = await sendReminderEmail(mapped, { isDemo: row.isDemo });

      // Release claim on failure/unconfigured/allowlist-block so it can be retried
      if (!emailRes.sent) {
        await db
          .update(schema.appointments)
          .set({ reminderSentAt: null })
          .where(eq(schema.appointments.id, a.id));
      }

      results.push({
        appointmentId: a.id,
        businessId: a.businessId,
        confirmationCode: a.confirmationCode,
        sent: emailRes.sent,
        mode: emailRes.mode,
        id: emailRes.id,
        reason: emailRes.reason ?? "Delivered",
      });
    }

    return NextResponse.json({
      processed: results.length,
      results,
    });
  });
}

export async function POST(req: NextRequest) {
  return await handleReminders(req);
}

export async function GET(req: NextRequest) {
  return await handleReminders(req);
}

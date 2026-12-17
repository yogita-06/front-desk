import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { DEMO_BUSINESS_ID } from "@/lib/data/demo-store";
import { formatDateTimeInTz } from "@/lib/utils";
import type { Appointment } from "@/types/domain";

export type EmailMode = "test" | "production";

export type EmailDeliveryStatus =
  | "test"
  | "production"
  | "blocked_demo"
  | "test_blocked_allowlist"
  | "unconfigured"
  | "failed";

export interface EmailSendResult {
  sent: boolean;
  mode: EmailDeliveryStatus;
  id?: string;
  reason?: string;
}

export function isEmailConfigured(): boolean {
  const key = process.env.RESEND_API_KEY?.trim() ?? "";
  if (!key) return false;
  const lower = key.toLowerCase();
  return !(
    lower.includes("your-resend") ||
    lower.startsWith("re_xxx") ||
    lower.includes("placeholder") ||
    lower.includes("replace-with")
  );
}

export function getEmailMode(): EmailMode {
  const raw = (process.env.EMAIL_MODE ?? "").trim().toLowerCase();
  if (raw === "production") return "production";
  if (raw === "test") return "test";
  const from = (process.env.EMAIL_FROM ?? "").toLowerCase();
  return from.includes("onboarding@resend.dev") ? "test" : "production";
}

export function getEmailFromAddress(): string {
  return process.env.EMAIL_FROM?.trim() || "HomeServe AI <onboarding@resend.dev>";
}

export function getEmailTestAllowlist(): string[] {
  const raw = process.env.EMAIL_TEST_ALLOWLIST ?? "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes("@"));
}

export function isRecipientAllowlisted(recipient: string): boolean {
  const allowlist = getEmailTestAllowlist();
  if (allowlist.length === 0) return false;
  return allowlist.includes(recipient.trim().toLowerCase());
}

export function getEmailConfigStatus() {
  const configured = isEmailConfigured();
  const mode = configured ? getEmailMode() : "unconfigured";
  const allowlist = getEmailTestAllowlist();
  return {
    configured,
    mode,
    from: getEmailFromAddress(),
    allowlistConfigured: allowlist.length > 0,
    allowlistCount: allowlist.length,
  };
}

async function recordEmailDeliveryLog(params: {
  businessId?: string;
  to: string;
  subject: string;
  emailType: string;
  status: EmailDeliveryStatus;
  sent: boolean;
  resendId?: string;
  reason?: string;
  relatedEntityId?: string;
  idempotencyKey?: string;
}): Promise<void> {
  if (!isDatabaseConfigured() || !params.businessId) return;
  try {
    const db = getDb();
    const isTestMode = params.status === "test" || params.status === "test_blocked_allowlist";
    const title = params.sent
      ? isTestMode
        ? "Test Email Delivered"
        : "Email Delivered"
      : "Email Delivery Blocked / Failed";

    const message = params.sent
      ? `[${params.status}] ${params.emailType} sent to ${params.to} (Resend ID: ${params.resendId ?? "n/a"})`
      : `[${params.status}] ${params.emailType} to ${params.to}: ${params.reason ?? "Not sent"}`;

    await db
      .insert(schema.notifications)
      .values({
        businessId: params.businessId,
        type: params.sent ? "email_sent" : "email_failed",
        title,
        message,
        relatedEntityId: params.relatedEntityId ?? null,
        idempotencyKey: params.idempotencyKey ?? null,
      })
      .onConflictDoNothing();

    await db.insert(schema.auditLogs).values({
      businessId: params.businessId,
      action: "email_delivery",
      entityType: "email",
      entityId: params.relatedEntityId ?? null,
      metadata: {
        to: params.to,
        subject: params.subject,
        emailType: params.emailType,
        mode: params.status,
        sent: params.sent,
        resendId: params.resendId ?? null,
        reason: params.reason ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to record email delivery status in PostgreSQL:", err);
  }
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  businessId?: string;
  isDemo?: boolean;
  emailType?: string;
  relatedEntityId?: string;
  idempotencyKey?: string;
}): Promise<EmailSendResult> {
  const emailType = params.emailType ?? "transactional";
  const isDemoBusiness =
    Boolean(params.isDemo) || params.businessId === DEMO_BUSINESS_ID;

  // Never allow public demo visitors to trigger real outbound emails
  if (isDemoBusiness) {
    return {
      sent: false,
      mode: "blocked_demo",
      reason: "Real email delivery is disabled for public demo visitors.",
    };
  }

  if (!isEmailConfigured()) {
    const reason = "RESEND_API_KEY is not configured.";
    await recordEmailDeliveryLog({
      businessId: params.businessId,
      to: params.to,
      subject: params.subject,
      emailType,
      status: "unconfigured",
      sent: false,
      reason,
      relatedEntityId: params.relatedEntityId,
      idempotencyKey: params.idempotencyKey,
    });
    return { sent: false, mode: "unconfigured", reason };
  }

  const mode = getEmailMode();
  if (mode === "test" && !isRecipientAllowlisted(params.to)) {
    const reason =
      "Recipient is not in EMAIL_TEST_ALLOWLIST (Resend test mode restricts delivery to approved test addresses).";
    await recordEmailDeliveryLog({
      businessId: params.businessId,
      to: params.to,
      subject: params.subject,
      emailType,
      status: "test_blocked_allowlist",
      sent: false,
      reason,
      relatedEntityId: params.relatedEntityId,
      idempotencyKey: params.idempotencyKey,
    });
    return { sent: false, mode: "test_blocked_allowlist", reason };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: getEmailFromAddress(),
        to: [params.to],
        subject: mode === "test" ? `[TEST] ${params.subject}` : params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      let detail = `Resend API returned ${res.status}`;
      try {
        const errJson = (await res.json()) as { message?: string };
        if (errJson?.message) detail = `${detail}: ${errJson.message}`;
      } catch {
        // ignore JSON parse error
      }
      await recordEmailDeliveryLog({
        businessId: params.businessId,
        to: params.to,
        subject: params.subject,
        emailType,
        status: "failed",
        sent: false,
        reason: detail,
        relatedEntityId: params.relatedEntityId,
        idempotencyKey: params.idempotencyKey,
      });
      return { sent: false, mode: "failed", reason: detail };
    }

    const data = (await res.json()) as { id?: string };
    await recordEmailDeliveryLog({
      businessId: params.businessId,
      to: params.to,
      subject: params.subject,
      emailType,
      status: mode,
      sent: true,
      resendId: data.id,
      relatedEntityId: params.relatedEntityId,
      idempotencyKey: params.idempotencyKey,
    });
    return { sent: true, mode, id: data.id };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Email delivery error";
    await recordEmailDeliveryLog({
      businessId: params.businessId,
      to: params.to,
      subject: params.subject,
      emailType,
      status: "failed",
      sent: false,
      reason,
      relatedEntityId: params.relatedEntityId,
      idempotencyKey: params.idempotencyKey,
    });
    return { sent: false, mode: "failed", reason };
  }
}

export async function sendBookingConfirmationEmail(
  appointment: Appointment,
  opts?: { isDemo?: boolean }
): Promise<EmailSendResult> {
  if (!appointment.customer_email) {
    return { sent: false, mode: getEmailMode(), reason: "No customer email on file." };
  }
  const when = formatDateTimeInTz(appointment.start_time);
  return await sendTransactionalEmail({
    to: appointment.customer_email,
    subject: `Appointment Confirmed (${appointment.confirmation_code}) — ${appointment.service_name}`,
    html: `<div style="font-family:sans-serif;line-height:1.5"><h2>Appointment Confirmed</h2><p>Hi ${appointment.customer_name},</p><p>Your <strong>${appointment.service_name}</strong> appointment is confirmed for <strong>${when}</strong>.</p><p><strong>Confirmation Code:</strong> ${appointment.confirmation_code}</p>${appointment.address ? `<p><strong>Service Address:</strong> ${appointment.address}</p>` : ""}<p>Need to reschedule or cancel? Reply to our AI receptionist anytime with your confirmation code.</p></div>`,
    businessId: appointment.business_id,
    isDemo: opts?.isDemo,
    emailType: "booking_confirmation",
    relatedEntityId: appointment.id,
    idempotencyKey: `email-confirm-${appointment.id}`,
  });
}

export async function sendRescheduleEmail(
  appointment: Appointment,
  opts?: { isDemo?: boolean }
): Promise<EmailSendResult> {
  if (!appointment.customer_email) {
    return { sent: false, mode: getEmailMode(), reason: "No customer email on file." };
  }
  const when = formatDateTimeInTz(appointment.start_time);
  return await sendTransactionalEmail({
    to: appointment.customer_email,
    subject: `Appointment Rescheduled (${appointment.confirmation_code})`,
    html: `<div style="font-family:sans-serif;line-height:1.5"><h2>Appointment Rescheduled</h2><p>Hi ${appointment.customer_name},</p><p>Your <strong>${appointment.service_name}</strong> appointment (${appointment.confirmation_code}) has been moved to <strong>${when}</strong>.</p></div>`,
    businessId: appointment.business_id,
    isDemo: opts?.isDemo,
    emailType: "appointment_rescheduled",
    relatedEntityId: appointment.id,
  });
}

export async function sendCancellationEmail(
  appointment: Appointment,
  opts?: { isDemo?: boolean }
): Promise<EmailSendResult> {
  if (!appointment.customer_email) {
    return { sent: false, mode: getEmailMode(), reason: "No customer email on file." };
  }
  return await sendTransactionalEmail({
    to: appointment.customer_email,
    subject: `Appointment Cancelled (${appointment.confirmation_code})`,
    html: `<div style="font-family:sans-serif;line-height:1.5"><h2>Appointment Cancelled</h2><p>Hi ${appointment.customer_name},</p><p>Your <strong>${appointment.service_name}</strong> appointment (${appointment.confirmation_code}) has been cancelled.</p></div>`,
    businessId: appointment.business_id,
    isDemo: opts?.isDemo,
    emailType: "appointment_cancelled",
    relatedEntityId: appointment.id,
    idempotencyKey: `email-cancel-${appointment.id}`,
  });
}

export async function sendReminderEmail(
  appointment: Appointment,
  opts?: { isDemo?: boolean }
): Promise<EmailSendResult> {
  if (!appointment.customer_email) {
    return { sent: false, mode: getEmailMode(), reason: "No customer email on file." };
  }
  const when = formatDateTimeInTz(appointment.start_time);
  return await sendTransactionalEmail({
    to: appointment.customer_email,
    subject: `Reminder: ${appointment.service_name} (${appointment.confirmation_code})`,
    html: `<div style="font-family:sans-serif;line-height:1.5"><h2>Upcoming Appointment Reminder</h2><p>Hi ${appointment.customer_name},</p><p>This is a friendly reminder for your upcoming <strong>${appointment.service_name}</strong> appointment scheduled for <strong>${when}</strong>.</p><p><strong>Confirmation Code:</strong> ${appointment.confirmation_code}</p>${appointment.address ? `<p><strong>Service Address:</strong> ${appointment.address}</p>` : ""}</div>`,
    businessId: appointment.business_id,
    isDemo: opts?.isDemo,
    emailType: "appointment_reminder",
    relatedEntityId: appointment.id,
    idempotencyKey: `email-reminder-${appointment.id}`,
  });
}

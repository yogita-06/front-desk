import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb, getSqlClient, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import {
  DEMO_BUSINESS_ID,
  DEMO_BUSINESS_SLUG,
  getDemoDatabase,
} from "@/lib/data/demo-store";
import { computeAvailableSlots, hasAppointmentConflict } from "@/lib/scheduling/engine";
import { generateConfirmationCode } from "@/lib/utils";
import type {
  AITone,
  Appointment,
  AppointmentStatus,
  Business,
  BusinessHour,
  ChatMessage,
  Conversation,
  ConversationStatus,
  DashboardMetrics,
  FollowUpItem,
  IntegrationItem,
  KnowledgeBaseItem,
  Lead,
  LeadStatus,
  NotificationItem,
  Service,
  StaffAvailability,
  TimeSlot,
} from "@/types/domain";

function mapBusiness(row: typeof schema.businesses.$inferSelect): Business {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    industry: row.industry,
    tagline: row.tagline,
    description: row.description,
    phone: row.phone,
    email: row.email,
    website: row.website,
    address: row.address,
    city: row.city,
    state: row.state,
    postal_code: row.postalCode,
    country: row.country,
    timezone: row.timezone,
    service_areas: row.serviceAreas ?? [],
    ai_receptionist_name: row.aiReceptionistName,
    ai_tone: row.aiTone as AITone,
    custom_instructions: row.customInstructions,
    cancellation_policy: row.cancellationPolicy,
    brand_color: row.brandColor,
    widget_greeting: row.widgetGreeting,
    approved_domains: row.approvedDomains ?? [],
    booking_buffer_minutes: row.bookingBufferMinutes,
    max_advance_days: row.maxAdvanceDays,
    data_retention_days: row.dataRetentionDays,
    is_demo: row.isDemo,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

function mapService(row: typeof schema.services.$inferSelect): Service {
  return {
    id: row.id,
    business_id: row.businessId,
    name: row.name,
    category: row.category,
    description: row.description,
    duration_minutes: row.durationMinutes,
    price_min: row.priceMin ? Number(row.priceMin) : null,
    price_max: row.priceMax ? Number(row.priceMax) : null,
    price_label: row.priceLabel,
    requires_address: row.requiresAddress,
    is_active: row.isActive,
    sort_order: row.sortOrder,
  };
}

function mapLead(row: typeof schema.leads.$inferSelect): Lead {
  return {
    id: row.id,
    business_id: row.businessId,
    customer_id: row.customerId,
    service_id: row.serviceId,
    customer_name: row.customerName,
    customer_email: row.customerEmail,
    customer_phone: row.customerPhone,
    service_requested: row.serviceRequested,
    postal_code: row.postalCode,
    address: row.address,
    urgency: row.urgency as Lead["urgency"],
    status: row.status as LeadStatus,
    source: row.source as Lead["source"],
    estimated_value: row.estimatedValue ? Number(row.estimatedValue) : null,
    follow_up_notes: row.followUpNotes,
    qualification_summary: row.qualificationSummary,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

function mapAppointment(row: typeof schema.appointments.$inferSelect): Appointment {
  return {
    id: row.id,
    business_id: row.businessId,
    customer_id: row.customerId,
    lead_id: row.leadId,
    service_id: row.serviceId,
    confirmation_code: row.confirmationCode,
    customer_name: row.customerName,
    customer_email: row.customerEmail,
    customer_phone: row.customerPhone,
    service_name: row.serviceName,
    address: row.address,
    notes: row.notes,
    assigned_staff: row.assignedStaff,
    start_time: row.startTime.toISOString(),
    end_time: row.endTime.toISOString(),
    status: row.status as AppointmentStatus,
    google_calendar_event_id: row.googleCalendarEventId,
    reminder_sent_at: row.reminderSentAt ? row.reminderSentAt.toISOString() : null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

function mapKb(row: typeof schema.knowledgeBase.$inferSelect): KnowledgeBaseItem {
  return {
    id: row.id,
    business_id: row.businessId,
    category: row.category as KnowledgeBaseItem["category"],
    title: row.title,
    content: row.content,
    is_active: row.isActive,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

function mapNotification(row: typeof schema.notifications.$inferSelect): NotificationItem {
  return {
    id: row.id,
    business_id: row.businessId,
    type: row.type as NotificationItem["type"],
    title: row.title,
    message: row.message,
    is_read: row.isRead,
    related_entity_id: row.relatedEntityId,
    created_at: row.createdAt.toISOString(),
  };
}

export async function getBusinessBySlugOrId(identifier?: string): Promise<Business | null> {
  const slugOrId = identifier || DEMO_BUSINESS_SLUG;

  if (isDatabaseConfigured()) {
    const db = getDb();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      slugOrId
    );
    const [row] = await db
      .select()
      .from(schema.businesses)
      .where(isUuid ? eq(schema.businesses.id, slugOrId) : eq(schema.businesses.slug, slugOrId))
      .limit(1);

    return row ? mapBusiness(row) : null;
  }

  const demo = getDemoDatabase();
  return (
    demo.businesses.find((b) => b.slug === slugOrId || b.id === slugOrId) ??
    demo.businesses[0] ??
    null
  );
}

export async function getServicesForBusiness(businessId: string): Promise<Service[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.services)
      .where(
        and(eq(schema.services.businessId, businessId), eq(schema.services.isActive, true))
      )
      .orderBy(asc(schema.services.sortOrder));
    return rows.map(mapService);
  }
  return getDemoDatabase().services.filter(
    (s) => s.business_id === businessId && s.is_active
  );
}

export async function getKnowledgeBaseForBusiness(
  businessId: string
): Promise<KnowledgeBaseItem[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.knowledgeBase)
      .where(
        and(
          eq(schema.knowledgeBase.businessId, businessId),
          eq(schema.knowledgeBase.isActive, true)
        )
      )
      .orderBy(desc(schema.knowledgeBase.createdAt));
    return rows.map(mapKb);
  }
  return getDemoDatabase().knowledgeBase.filter(
    (k) => k.business_id === businessId && k.is_active
  );
}

export async function addKnowledgeBaseItem(
  businessId: string,
  input: {
    category: KnowledgeBaseItem["category"];
    title: string;
    content: string;
    isActive: boolean;
  }
): Promise<KnowledgeBaseItem> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .insert(schema.knowledgeBase)
      .values({
        businessId,
        category: input.category,
        title: input.title,
        content: input.content,
        isActive: input.isActive,
      })
      .returning();
    return mapKb(row);
  }

  const now = new Date().toISOString();
  const item: KnowledgeBaseItem = {
    id: `kb-${Date.now()}`,
    business_id: businessId,
    category: input.category,
    title: input.title,
    content: input.content,
    is_active: input.isActive,
    created_at: now,
    updated_at: now,
  };
  getDemoDatabase().knowledgeBase.unshift(item);
  return item;
}

export async function deleteKnowledgeBaseItem(
  businessId: string,
  itemId: string
): Promise<boolean> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const deleted = await db
      .delete(schema.knowledgeBase)
      .where(
        and(
          eq(schema.knowledgeBase.businessId, businessId),
          eq(schema.knowledgeBase.id, itemId)
        )
      )
      .returning({ id: schema.knowledgeBase.id });
    return deleted.length > 0;
  }

  const db = getDemoDatabase();
  const before = db.knowledgeBase.length;
  db.knowledgeBase = db.knowledgeBase.filter(
    (k) => !(k.business_id === businessId && k.id === itemId)
  );
  return db.knowledgeBase.length < before;
}

export async function getBusinessHours(businessId: string): Promise<BusinessHour[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.businessHours)
      .where(eq(schema.businessHours.businessId, businessId))
      .orderBy(asc(schema.businessHours.dayOfWeek));
    return rows.map((r) => ({
      id: r.id,
      business_id: r.businessId,
      day_of_week: r.dayOfWeek,
      is_closed: r.isClosed,
      open_time: r.openTime,
      close_time: r.closeTime,
    }));
  }
  return getDemoDatabase().businessHours.filter((h) => h.business_id === businessId);
}

export async function getStaffAvailability(businessId: string): Promise<StaffAvailability[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.staffAvailability)
      .where(eq(schema.staffAvailability.businessId, businessId));
    return rows.map((r) => ({
      id: r.id,
      business_id: r.businessId,
      staff_name: r.staffName,
      staff_role: r.staffRole,
      is_active: r.isActive,
      blocked_date: r.blockedDate,
      blocked_start_time: r.blockedStartTime,
      blocked_end_time: r.blockedEndTime,
      is_holiday: r.isHoliday,
      reason: r.reason,
    }));
  }
  return getDemoDatabase().staffAvailability.filter((s) => s.business_id === businessId);
}

export async function getAvailableTimeSlots(params: {
  businessId: string;
  serviceId?: string;
  date: string;
}): Promise<{ slots: TimeSlot[]; service: Service | null; business: Business | null }> {
  const business = await getBusinessBySlugOrId(params.businessId);
  if (!business) return { slots: [], service: null, business: null };

  const services = await getServicesForBusiness(business.id);
  const service =
    services.find((s) => s.id === params.serviceId) ?? services[0] ?? null;
  if (!service) return { slots: [], service: null, business };

  const [hours, appointments, staffAvailability] = await Promise.all([
    getBusinessHours(business.id),
    getAppointments(business.id),
    getStaffAvailability(business.id),
  ]);

  const slots = computeAvailableSlots({
    business,
    service,
    businessHours: hours,
    staffAvailability,
    existingAppointments: appointments,
    date: params.date,
  });

  return { slots, service, business };
}

export async function getLeads(businessId: string): Promise<Lead[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.leads)
      .where(eq(schema.leads.businessId, businessId))
      .orderBy(desc(schema.leads.createdAt));
    return rows.map(mapLead);
  }
  return getDemoDatabase().leads.filter((l) => l.business_id === businessId);
}

export async function createLead(
  businessId: string,
  input: {
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    serviceRequested?: string;
    postalCode?: string;
    address?: string;
    urgency?: Lead["urgency"];
    source?: Lead["source"];
    qualificationSummary?: string;
    estimatedValue?: number;
  }
): Promise<Lead> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .insert(schema.leads)
      .values({
        businessId,
        customerName: input.customerName,
        customerEmail: input.customerEmail || null,
        customerPhone: input.customerPhone || null,
        serviceRequested: input.serviceRequested || null,
        postalCode: input.postalCode || null,
        address: input.address || null,
        urgency: input.urgency ?? "normal",
        status: "qualified",
        source: input.source ?? "ai_chat",
        qualificationSummary: input.qualificationSummary || null,
        estimatedValue:
          input.estimatedValue !== undefined ? String(input.estimatedValue) : null,
      })
      .returning();

    await createNotification(businessId, {
      type: "new_lead",
      title: "New Qualified Lead Captured",
      message: `${input.customerName} inquired about ${input.serviceRequested ?? "a service"}.`,
      relatedEntityId: row.id,
    });
    return mapLead(row);
  }

  const now = new Date().toISOString();
  const lead: Lead = {
    id: `lead-${Date.now()}`,
    business_id: businessId,
    customer_name: input.customerName,
    customer_email: input.customerEmail,
    customer_phone: input.customerPhone,
    service_requested: input.serviceRequested,
    postal_code: input.postalCode,
    address: input.address,
    urgency: input.urgency ?? "normal",
    status: "qualified",
    source: input.source ?? "ai_chat",
    qualification_summary: input.qualificationSummary,
    estimated_value: input.estimatedValue,
    created_at: now,
    updated_at: now,
  };
  getDemoDatabase().leads.unshift(lead);
  await createNotification(businessId, {
    type: "new_lead",
    title: "New Qualified Lead Captured",
    message: `${input.customerName} inquired about ${input.serviceRequested ?? "a service"}.`,
    relatedEntityId: lead.id,
  });
  return lead;
}

export async function updateLead(
  businessId: string,
  leadId: string,
  patch: { status?: LeadStatus; followUpNotes?: string; estimatedValue?: number }
): Promise<Lead | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .update(schema.leads)
      .set({
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.followUpNotes !== undefined ? { followUpNotes: patch.followUpNotes } : {}),
        ...(patch.estimatedValue !== undefined
          ? { estimatedValue: String(patch.estimatedValue) }
          : {}),
      })
      .where(and(eq(schema.leads.businessId, businessId), eq(schema.leads.id, leadId)))
      .returning();
    return row ? mapLead(row) : null;
  }

  const lead = getDemoDatabase().leads.find(
    (l) => l.business_id === businessId && l.id === leadId
  );
  if (!lead) return null;
  if (patch.status) lead.status = patch.status;
  if (patch.followUpNotes !== undefined) lead.follow_up_notes = patch.followUpNotes;
  if (patch.estimatedValue !== undefined) lead.estimated_value = patch.estimatedValue;
  lead.updated_at = new Date().toISOString();
  return lead;
}

export async function getAppointments(businessId: string): Promise<Appointment[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.appointments)
      .where(eq(schema.appointments.businessId, businessId))
      .orderBy(asc(schema.appointments.startTime));
    return rows.map(mapAppointment);
  }
  return getDemoDatabase().appointments.filter((a) => a.business_id === businessId);
}

export async function bookAppointment(params: {
  businessId: string;
  serviceId?: string;
  serviceName: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  address?: string;
  notes?: string;
  startTime: string;
  endTime?: string;
  idempotencyKey?: string;
}): Promise<{ appointment?: Appointment; error?: string }> {
  const business = await getBusinessBySlugOrId(params.businessId);
  if (!business) return { error: "Business not found" };

  const services = await getServicesForBusiness(business.id);
  const matchedService =
    services.find((s) => s.id === params.serviceId) ??
    services.find((s) =>
      s.name.toLowerCase().includes(params.serviceName.toLowerCase())
    );
  const durationMin = matchedService?.duration_minutes ?? 60;
  const startMs = new Date(params.startTime).getTime();
  if (Number.isNaN(startMs)) {
    return { error: "Invalid startTime format" };
  }
  const endTime =
    params.endTime ?? new Date(startMs + durationMin * 60_000).toISOString();
  const confirmationCode = generateConfirmationCode("HS");

  if (isDatabaseConfigured()) {
    try {
      const sql = getSqlClient();
      const [row] = await sql`
        SELECT * FROM public.book_appointment_atomic(
          ${business.id}::uuid,
          ${matchedService?.id ?? null}::uuid,
          ${params.serviceName},
          ${params.customerName},
          ${params.customerEmail ?? null},
          ${params.customerPhone ?? null},
          ${params.address ?? null},
          ${params.notes ?? null},
          ${params.startTime}::timestamptz,
          ${endTime}::timestamptz,
          ${confirmationCode},
          ${params.idempotencyKey ?? null}
        )
      `;

      const appointment: Appointment = {
        id: row.id,
        business_id: row.business_id,
        customer_id: row.customer_id,
        lead_id: row.lead_id,
        service_id: row.service_id,
        confirmation_code: row.confirmation_code,
        customer_name: row.customer_name,
        customer_email: row.customer_email,
        customer_phone: row.customer_phone,
        service_name: row.service_name,
        address: row.address,
        notes: row.notes,
        assigned_staff: row.assigned_staff,
        start_time: new Date(row.start_time).toISOString(),
        end_time: new Date(row.end_time).toISOString(),
        status: row.status,
        google_calendar_event_id: row.google_calendar_event_id,
        reminder_sent_at: row.reminder_sent_at
          ? new Date(row.reminder_sent_at).toISOString()
          : null,
        created_at: new Date(row.created_at).toISOString(),
        updated_at: new Date(row.updated_at).toISOString(),
      };

      await createNotification(business.id, {
        type: "booking_confirmed",
        title: "Appointment Confirmed",
        message: `${params.customerName} booked ${params.serviceName} (${confirmationCode}).`,
        relatedEntityId: appointment.id,
        idempotencyKey: params.idempotencyKey ? `notif-${params.idempotencyKey}` : undefined,
      });

      return { appointment };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const code = (err as { code?: string })?.code;
      if (msg.includes("no_overlapping_business_appointments") || code === "23P01") {
        return {
          error:
            "That time slot conflicts with an existing reservation. Please choose another available slot.",
        };
      }
      return { error: msg };
    }
  }

  // Fallback for offline unit tests
  const db = getDemoDatabase();
  const businessAppts = db.appointments.filter((a) => a.business_id === business.id);
  if (
    hasAppointmentConflict(
      businessAppts,
      params.startTime,
      endTime,
      business.booking_buffer_minutes
    )
  ) {
    return {
      error:
        "That time slot conflicts with an existing reservation. Please choose another available slot.",
    };
  }

  const now = new Date().toISOString();
  const appointment: Appointment = {
    id: `appt-${Date.now()}`,
    business_id: business.id,
    service_id: matchedService?.id,
    confirmation_code: confirmationCode,
    customer_name: params.customerName,
    customer_email: params.customerEmail,
    customer_phone: params.customerPhone,
    service_name: params.serviceName,
    address: params.address,
    notes: params.notes,
    assigned_staff: "Marcus Vance",
    start_time: params.startTime,
    end_time: endTime,
    status: "confirmed",
    created_at: now,
    updated_at: now,
  };
  db.appointments.push(appointment);
  await createNotification(business.id, {
    type: "booking_confirmed",
    title: "Appointment Confirmed",
    message: `${params.customerName} booked ${params.serviceName} (${confirmationCode}).`,
    relatedEntityId: appointment.id,
  });
  return { appointment };
}

export async function rescheduleAppointment(params: {
  businessId: string;
  appointmentId?: string;
  confirmationCode?: string;
  newStartTime: string;
  newEndTime?: string;
}): Promise<{ appointment?: Appointment; error?: string }> {
  const business = await getBusinessBySlugOrId(params.businessId);
  if (!business) return { error: "Business not found" };

  const appointments = await getAppointments(business.id);
  const target = appointments.find(
    (a) =>
      (params.appointmentId && a.id === params.appointmentId) ||
      (params.confirmationCode &&
        a.confirmation_code.toUpperCase() === params.confirmationCode.toUpperCase())
  );
  if (!target) return { error: "Appointment not found" };

  const durationMs =
    new Date(target.end_time).getTime() - new Date(target.start_time).getTime();
  const newEndTime =
    params.newEndTime ??
    new Date(new Date(params.newStartTime).getTime() + durationMs).toISOString();

  if (
    hasAppointmentConflict(
      appointments,
      params.newStartTime,
      newEndTime,
      business.booking_buffer_minutes,
      target.id
    )
  ) {
    return { error: "The requested new time slot is unavailable." };
  }

  if (isDatabaseConfigured()) {
    try {
      const db = getDb();
      const [row] = await db
        .update(schema.appointments)
        .set({
          startTime: new Date(params.newStartTime),
          endTime: new Date(newEndTime),
          status: "confirmed",
        })
        .where(
          and(
            eq(schema.appointments.businessId, business.id),
            eq(schema.appointments.id, target.id)
          )
        )
        .returning();
      if (!row) return { error: "Appointment not found" };
      await createNotification(business.id, {
        type: "booking_rescheduled",
        title: "Appointment Rescheduled",
        message: `${target.customer_name} (${target.confirmation_code}) rescheduled.`,
        relatedEntityId: target.id,
      });
      return { appointment: mapAppointment(row) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Reschedule failed" };
    }
  }

  target.start_time = params.newStartTime;
  target.end_time = newEndTime;
  target.status = "confirmed";
  target.updated_at = new Date().toISOString();
  return { appointment: target };
}

export async function cancelAppointment(params: {
  businessId: string;
  appointmentId?: string;
  confirmationCode?: string;
  reason?: string;
}): Promise<{ appointment?: Appointment; error?: string }> {
  const appointments = await getAppointments(params.businessId);
  const target = appointments.find(
    (a) =>
      (params.appointmentId && a.id === params.appointmentId) ||
      (params.confirmationCode &&
        a.confirmation_code.toUpperCase() === params.confirmationCode.toUpperCase())
  );
  if (!target) return { error: "Appointment not found" };

  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .update(schema.appointments)
      .set({
        status: "cancelled",
        notes: params.reason ? `Cancelled: ${params.reason}` : target.notes,
      })
      .where(
        and(
          eq(schema.appointments.businessId, params.businessId),
          eq(schema.appointments.id, target.id)
        )
      )
      .returning();
    if (!row) return { error: "Appointment not found" };
    await createNotification(params.businessId, {
      type: "booking_cancelled",
      title: "Appointment Cancelled",
      message: `${target.customer_name} (${target.confirmation_code}) cancelled.`,
      relatedEntityId: target.id,
    });
    return { appointment: mapAppointment(row) };
  }

  target.status = "cancelled";
  if (params.reason) target.notes = `Cancelled: ${params.reason}`;
  target.updated_at = new Date().toISOString();
  return { appointment: target };
}

export async function createNotification(
  businessId: string,
  input: {
    type: NotificationItem["type"];
    title: string;
    message: string;
    relatedEntityId?: string;
    idempotencyKey?: string;
  }
): Promise<NotificationItem> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .insert(schema.notifications)
      .values({
        businessId,
        type: input.type,
        title: input.title,
        message: input.message,
        relatedEntityId: input.relatedEntityId ?? null,
        idempotencyKey: input.idempotencyKey ?? null,
      })
      .onConflictDoNothing()
      .returning();
    if (row) return mapNotification(row);
  }

  const item: NotificationItem = {
    id: `notif-${Date.now()}`,
    business_id: businessId,
    type: input.type,
    title: input.title,
    message: input.message,
    is_read: false,
    related_entity_id: input.relatedEntityId,
    created_at: new Date().toISOString(),
  };
  getDemoDatabase().notifications.unshift(item);
  return item;
}

export async function getNotifications(businessId: string): Promise<NotificationItem[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.notifications)
      .where(eq(schema.notifications.businessId, businessId))
      .orderBy(desc(schema.notifications.createdAt))
      .limit(30);
    return rows.map(mapNotification);
  }
  return getDemoDatabase().notifications.filter((n) => n.business_id === businessId);
}

export async function getConversations(
  businessId: string
): Promise<Array<Conversation & { messages: ChatMessage[] }>> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const convs = await db
      .select()
      .from(schema.conversations)
      .where(eq(schema.conversations.businessId, businessId))
      .orderBy(desc(schema.conversations.updatedAt))
      .limit(50);

    if (convs.length === 0) return [];

    const convIds = convs.map((c) => c.id);
    const allMsgs = await db
      .select()
      .from(schema.messages)
      .where(inArray(schema.messages.conversationId, convIds))
      .orderBy(asc(schema.messages.createdAt));

    const msgsByConv = new Map<string, ChatMessage[]>();
    for (const m of allMsgs) {
      const list = msgsByConv.get(m.conversationId) ?? [];
      list.push({
        id: m.id,
        conversation_id: m.conversationId,
        business_id: m.businessId,
        role: m.role as ChatMessage["role"],
        content: m.content,
        tool_calls: (m.toolCalls as Record<string, unknown>[] | null) ?? null,
        created_at: m.createdAt.toISOString(),
      });
      msgsByConv.set(m.conversationId, list);
    }

    return convs.map((c) => ({
      id: c.id,
      business_id: c.businessId,
      customer_id: c.customerId,
      lead_id: c.leadId,
      session_token: c.sessionToken,
      channel: c.channel as Conversation["channel"],
      intent: c.intent,
      status: c.status as ConversationStatus,
      handoff_requested: c.handoffRequested,
      handoff_reason: c.handoffReason,
      customer_name: c.customerName,
      customer_email: c.customerEmail,
      customer_phone: c.customerPhone,
      created_at: c.createdAt.toISOString(),
      updated_at: c.updatedAt.toISOString(),
      messages: msgsByConv.get(c.id) ?? [],
    }));
  }

  const db = getDemoDatabase();
  return db.conversations
    .filter((c) => c.business_id === businessId)
    .map((c) => ({
      ...c,
      messages: db.messages.filter((m) => m.conversation_id === c.id),
    }));
}

export async function recordConversationTurn(params: {
  businessId: string;
  sessionToken: string;
  channel: Conversation["channel"];
  userMessage: string;
  assistantMessage: string;
  intent?: string;
  handoffRequested?: boolean;
  handoffReason?: string;
}): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(schema.conversations)
      .where(
        and(
          eq(schema.conversations.businessId, params.businessId),
          eq(schema.conversations.sessionToken, params.sessionToken)
        )
      )
      .limit(1);

    let convId = existing?.id;
    if (!convId) {
      const [inserted] = await db
        .insert(schema.conversations)
        .values({
          businessId: params.businessId,
          sessionToken: params.sessionToken,
          channel: params.channel,
          intent: params.intent ?? "general_inquiry",
          status: params.handoffRequested ? "escalated" : "active",
          handoffRequested: Boolean(params.handoffRequested),
          handoffReason: params.handoffReason ?? null,
        })
        .returning({ id: schema.conversations.id });
      convId = inserted.id;
    } else if (params.handoffRequested) {
      await db
        .update(schema.conversations)
        .set({
          handoffRequested: true,
          status: "escalated",
          handoffReason: params.handoffReason ?? null,
        })
        .where(eq(schema.conversations.id, convId));
    }

    await db.insert(schema.messages).values([
      {
        conversationId: convId,
        businessId: params.businessId,
        role: "user",
        content: params.userMessage,
      },
      {
        conversationId: convId,
        businessId: params.businessId,
        role: "assistant",
        content: params.assistantMessage,
      },
    ]);
    return;
  }

  const db = getDemoDatabase();
  let conv = db.conversations.find(
    (c) => c.business_id === params.businessId && c.session_token === params.sessionToken
  );
  const now = new Date().toISOString();
  if (!conv) {
    conv = {
      id: `conv-${Date.now()}`,
      business_id: params.businessId,
      session_token: params.sessionToken,
      channel: params.channel,
      intent: params.intent ?? "general_inquiry",
      status: params.handoffRequested ? "escalated" : "active",
      handoff_requested: Boolean(params.handoffRequested),
      handoff_reason: params.handoffReason,
      created_at: now,
      updated_at: now,
    };
    db.conversations.unshift(conv);
  }
  db.messages.push(
    {
      id: `msg-${Date.now()}-u`,
      conversation_id: conv.id,
      business_id: params.businessId,
      role: "user",
      content: params.userMessage,
      created_at: now,
    },
    {
      id: `msg-${Date.now()}-a`,
      conversation_id: conv.id,
      business_id: params.businessId,
      role: "assistant",
      content: params.assistantMessage,
      created_at: now,
    }
  );
}

export function computeDashboardMetrics(
  leads: Lead[],
  appointments: Appointment[],
  conversations: Array<Conversation & { messages: ChatMessage[] }>
): DashboardMetrics {
  const totalLeads = leads.length;
  const newLeads = leads.filter((l) => l.status === "new").length;
  const totalAppointments = appointments.length;
  const confirmedAppointments = appointments.filter((a) => a.status === "confirmed").length;
  const completedAppointments = appointments.filter((a) => a.status === "completed").length;
  const cancelledAppointments = appointments.filter((a) => a.status === "cancelled").length;
  const aiConversations = conversations.length;
  const bookedOrConverted = leads.filter(
    (l) => l.status === "booked" || l.status === "converted"
  ).length;
  const conversionRate =
    totalLeads > 0 ? Math.round((bookedOrConverted / totalLeads) * 100) : 0;

  return {
    totalLeads,
    newLeads,
    totalAppointments,
    confirmedAppointments,
    completedAppointments,
    cancelledAppointments,
    aiConversations,
    conversionRate,
  };
}

export async function getDashboardMetrics(businessId: string): Promise<DashboardMetrics> {
  const [leads, appointments, conversations] = await Promise.all([
    getLeads(businessId),
    getAppointments(businessId),
    getConversations(businessId),
  ]);
  return computeDashboardMetrics(leads, appointments, conversations);
}

export async function getIntegrations(businessId: string): Promise<IntegrationItem[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.integrations)
      .where(eq(schema.integrations.businessId, businessId));
    return rows.map((r) => {
      const rawCfg = (r.config as Record<string, unknown>) ?? {};
      const { access_token: _a, refresh_token: _r, ...safeCfg } = rawCfg;
      void _a;
      void _r;
      return {
        id: r.id,
        business_id: r.businessId,
        provider: r.provider as IntegrationItem["provider"],
        status: r.status as IntegrationItem["status"],
        config: safeCfg,
        last_synced_at: r.lastSyncedAt ? r.lastSyncedAt.toISOString() : null,
      };
    });
  }
  return getDemoDatabase().integrations.filter((i) => i.business_id === businessId);
}

export async function getFollowUps(businessId: string): Promise<FollowUpItem[]> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.followUps)
      .where(eq(schema.followUps.businessId, businessId))
      .orderBy(desc(schema.followUps.scheduledFor));
    return rows.map((r) => ({
      id: r.id,
      business_id: r.businessId,
      lead_id: r.leadId,
      customer_id: r.customerId,
      channel: r.channel as FollowUpItem["channel"],
      status: r.status as FollowUpItem["status"],
      scheduled_for: r.scheduledFor.toISOString(),
      subject: r.subject,
      message_body: r.messageBody,
      sent_at: r.sentAt ? r.sentAt.toISOString() : null,
      retry_count: r.retryCount,
      created_at: r.createdAt.toISOString(),
    }));
  }
  return getDemoDatabase().followUps.filter((f) => f.business_id === businessId);
}

export async function updateBusinessSettings(
  businessId: string,
  patch: Partial<Business>
): Promise<Business | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .update(schema.businesses)
      .set({
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.tagline !== undefined ? { tagline: patch.tagline } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.email !== undefined ? { email: patch.email } : {}),
        ...(patch.timezone !== undefined ? { timezone: patch.timezone } : {}),
        ...(patch.ai_receptionist_name !== undefined
          ? { aiReceptionistName: patch.ai_receptionist_name }
          : {}),
        ...(patch.ai_tone !== undefined ? { aiTone: patch.ai_tone } : {}),
        ...(patch.custom_instructions !== undefined
          ? { customInstructions: patch.custom_instructions }
          : {}),
        ...(patch.cancellation_policy !== undefined
          ? { cancellationPolicy: patch.cancellation_policy }
          : {}),
        ...(patch.brand_color !== undefined ? { brandColor: patch.brand_color } : {}),
        ...(patch.widget_greeting !== undefined
          ? { widgetGreeting: patch.widget_greeting }
          : {}),
        ...(patch.booking_buffer_minutes !== undefined
          ? { bookingBufferMinutes: patch.booking_buffer_minutes }
          : {}),
        ...(patch.approved_domains !== undefined
          ? { approvedDomains: patch.approved_domains }
          : {}),
      })
      .where(eq(schema.businesses.id, businessId))
      .returning();
    return row ? mapBusiness(row) : null;
  }

  const biz = getDemoDatabase().businesses.find((b) => b.id === businessId);
  if (!biz) return null;
  Object.assign(biz, patch, { updated_at: new Date().toISOString() });
  return biz;
}

export { DEMO_BUSINESS_ID, DEMO_BUSINESS_SLUG };

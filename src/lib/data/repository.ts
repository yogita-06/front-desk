import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  DEMO_BUSINESS_ID,
  DEMO_BUSINESS_SLUG,
  getDemoDatabase,
} from "@/lib/data/demo-store";
import { computeAvailableSlots, hasAppointmentConflict } from "@/lib/scheduling/engine";
import { generateConfirmationCode } from "@/lib/utils";
import type {
  Appointment,
  Business,
  BusinessHour,
  ChatMessage,
  Conversation,
  DashboardMetrics,
  FollowUpItem,
  IntegrationItem,
  KnowledgeBaseItem,
  Lead,
  LeadStatus,
  NotificationItem,
  Service,
  TimeSlot,
} from "@/types/domain";

function getAdminClientIfAvailable() {
  return createSupabaseAdminClient();
}

export async function getBusinessBySlugOrId(identifier?: string): Promise<Business | null> {
  const slugOrId = identifier || DEMO_BUSINESS_SLUG;
  const admin = getAdminClientIfAvailable();

  if (admin) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      slugOrId
    );
    const { data, error } = await admin
      .from("businesses")
      .select("*")
      .eq(isUuid ? "id" : "slug", slugOrId)
      .maybeSingle();

    if (!error && data) return data as Business;
  }

  const demo = getDemoDatabase();
  return (
    demo.businesses.find((b) => b.slug === slugOrId || b.id === slugOrId) ??
    demo.businesses[0] ??
    null
  );
}

export async function getServicesForBusiness(businessId: string): Promise<Service[]> {
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("services")
      .select("*")
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (!error && data && data.length > 0) return data as Service[];
  }
  return getDemoDatabase().services.filter(
    (s) => s.business_id === businessId && s.is_active
  );
}

export async function getKnowledgeBaseForBusiness(
  businessId: string
): Promise<KnowledgeBaseItem[]> {
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("knowledge_base")
      .select("*")
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    if (!error && data) return data as KnowledgeBaseItem[];
  }
  return getDemoDatabase().knowledgeBase.filter(
    (k) => k.business_id === businessId && k.is_active
  );
}

export async function addKnowledgeBaseItem(
  businessId: string,
  input: { category: KnowledgeBaseItem["category"]; title: string; content: string; isActive: boolean }
): Promise<KnowledgeBaseItem> {
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("knowledge_base")
      .insert({
        business_id: businessId,
        category: input.category,
        title: input.title,
        content: input.content,
        is_active: input.isActive,
      })
      .select("*")
      .single();
    if (!error && data) return data as KnowledgeBaseItem;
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

export async function deleteKnowledgeBaseItem(businessId: string, itemId: string): Promise<boolean> {
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { error } = await admin
      .from("knowledge_base")
      .delete()
      .eq("business_id", businessId)
      .eq("id", itemId);
    if (!error) return true;
  }
  const db = getDemoDatabase();
  const before = db.knowledgeBase.length;
  db.knowledgeBase = db.knowledgeBase.filter(
    (k) => !(k.business_id === businessId && k.id === itemId)
  );
  return db.knowledgeBase.length < before;
}

export async function getBusinessHours(businessId: string): Promise<BusinessHour[]> {
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("business_hours")
      .select("*")
      .eq("business_id", businessId)
      .order("day_of_week", { ascending: true });
    if (!error && data && data.length > 0) return data as BusinessHour[];
  }
  return getDemoDatabase().businessHours.filter((h) => h.business_id === businessId);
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

  const hours = await getBusinessHours(business.id);
  const appointments = await getAppointments(business.id);
  const staffAvailability = getDemoDatabase().staffAvailability.filter(
    (s) => s.business_id === business.id
  );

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
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("leads")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false });
    if (!error && data) return data as Lead[];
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
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("leads")
      .insert({
        business_id: businessId,
        customer_name: input.customerName,
        customer_email: input.customerEmail || null,
        customer_phone: input.customerPhone || null,
        service_requested: input.serviceRequested || null,
        postal_code: input.postalCode || null,
        address: input.address || null,
        urgency: input.urgency ?? "normal",
        status: "qualified",
        source: input.source ?? "ai_chat",
        qualification_summary: input.qualificationSummary || null,
        estimated_value: input.estimatedValue ?? null,
      })
      .select("*")
      .single();
    if (!error && data) {
      await createNotification(businessId, {
        type: "new_lead",
        title: "New Qualified Lead Captured",
        message: `${input.customerName} inquired about ${input.serviceRequested ?? "a service"}.`,
        relatedEntityId: data.id,
      });
      return data as Lead;
    }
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
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("leads")
      .update({
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.followUpNotes !== undefined ? { follow_up_notes: patch.followUpNotes } : {}),
        ...(patch.estimatedValue !== undefined ? { estimated_value: patch.estimatedValue } : {}),
      })
      .eq("business_id", businessId)
      .eq("id", leadId)
      .select("*")
      .single();
    if (!error && data) return data as Lead;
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
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("appointments")
      .select("*")
      .eq("business_id", businessId)
      .order("start_time", { ascending: true });
    if (!error && data) return data as Appointment[];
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

  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin.rpc("book_appointment_atomic", {
      p_business_id: business.id,
      p_service_id: matchedService?.id ?? null,
      p_service_name: params.serviceName,
      p_customer_name: params.customerName,
      p_customer_email: params.customerEmail ?? null,
      p_customer_phone: params.customerPhone ?? null,
      p_address: params.address ?? null,
      p_notes: params.notes ?? null,
      p_start_time: params.startTime,
      p_end_time: endTime,
      p_confirmation_code: confirmationCode,
      p_idempotency_key: params.idempotencyKey ?? null,
    });

    if (error) {
      if (error.message.includes("no_overlapping_business_appointments") || error.code === "23P01") {
        return { error: "That time slot was just booked. Please select another available slot." };
      }
      return { error: error.message };
    }

    if (data) {
      await createNotification(business.id, {
        type: "booking_confirmed",
        title: "Appointment Confirmed",
        message: `${params.customerName} booked ${params.serviceName} (${confirmationCode}).`,
        relatedEntityId: (data as Appointment).id,
        idempotencyKey: params.idempotencyKey ? `notif-${params.idempotencyKey}` : undefined,
      });
      return { appointment: data as Appointment };
    }
  }

  // Demo Store atomic check
  const db = getDemoDatabase();
  if (params.idempotencyKey) {
    const existingIdem = db.appointments.find(
      (a) => a.business_id === business.id && a.notes?.includes(params.idempotencyKey!)
    );
    if (existingIdem) return { appointment: existingIdem };
  }

  const businessAppts = db.appointments.filter((a) => a.business_id === business.id);
  const conflict = hasAppointmentConflict(
    businessAppts,
    params.startTime,
    endTime,
    business.booking_buffer_minutes
  );

  if (conflict) {
    return {
      error: "That time slot conflicts with an existing reservation. Please choose another available slot.",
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

  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("appointments")
      .update({
        start_time: params.newStartTime,
        end_time: newEndTime,
        status: "confirmed",
      })
      .eq("business_id", business.id)
      .eq("id", target.id)
      .select("*")
      .single();
    if (!error && data) return { appointment: data as Appointment };
  }

  target.start_time = params.newStartTime;
  target.end_time = newEndTime;
  target.status = "confirmed";
  target.updated_at = new Date().toISOString();
  await createNotification(business.id, {
    type: "booking_rescheduled",
    title: "Appointment Rescheduled",
    message: `${target.customer_name} (${target.confirmation_code}) rescheduled.`,
    relatedEntityId: target.id,
  });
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

  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("appointments")
      .update({
        status: "cancelled",
        notes: params.reason ? `Cancelled: ${params.reason}` : target.notes,
      })
      .eq("business_id", params.businessId)
      .eq("id", target.id)
      .select("*")
      .single();
    if (!error && data) return { appointment: data as Appointment };
  }

  target.status = "cancelled";
  if (params.reason) target.notes = `Cancelled: ${params.reason}`;
  target.updated_at = new Date().toISOString();
  await createNotification(params.businessId, {
    type: "booking_cancelled",
    title: "Appointment Cancelled",
    message: `${target.customer_name} (${target.confirmation_code}) cancelled.`,
    relatedEntityId: target.id,
  });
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
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("notifications")
      .insert({
        business_id: businessId,
        type: input.type,
        title: input.title,
        message: input.message,
        related_entity_id: input.relatedEntityId ?? null,
        idempotency_key: input.idempotencyKey ?? null,
      })
      .select("*")
      .single();
    if (!error && data) return data as NotificationItem;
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
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("notifications")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(30);
    if (!error && data) return data as NotificationItem[];
  }
  return getDemoDatabase().notifications.filter((n) => n.business_id === businessId);
}

export async function getConversations(
  businessId: string
): Promise<Array<Conversation & { messages: ChatMessage[] }>> {
  const db = getDemoDatabase();
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data: convs } = await admin
      .from("conversations")
      .select("*")
      .eq("business_id", businessId)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (convs && convs.length > 0) {
      const results = await Promise.all(
        (convs as Conversation[]).map(async (c) => {
          const { data: msgs } = await admin
            .from("messages")
            .select("*")
            .eq("conversation_id", c.id)
            .order("created_at", { ascending: true });
          return { ...c, messages: (msgs as ChatMessage[]) ?? [] };
        })
      );
      return results;
    }
  }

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
  } else {
    conv.updated_at = now;
    if (params.intent) conv.intent = params.intent;
    if (params.handoffRequested) {
      conv.handoff_requested = true;
      conv.status = "escalated";
      conv.handoff_reason = params.handoffReason;
    }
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

export async function getDashboardMetrics(businessId: string): Promise<DashboardMetrics> {
  const [leads, appointments, conversations] = await Promise.all([
    getLeads(businessId),
    getAppointments(businessId),
    getConversations(businessId),
  ]);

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

export async function getIntegrations(businessId: string): Promise<IntegrationItem[]> {
  return getDemoDatabase().integrations.filter((i) => i.business_id === businessId);
}

export async function getFollowUps(businessId: string): Promise<FollowUpItem[]> {
  return getDemoDatabase().followUps.filter((f) => f.business_id === businessId);
}

export async function updateBusinessSettings(
  businessId: string,
  patch: Partial<Business>
): Promise<Business | null> {
  const admin = getAdminClientIfAvailable();
  if (admin) {
    const { data, error } = await admin
      .from("businesses")
      .update(patch)
      .eq("id", businessId)
      .select("*")
      .single();
    if (!error && data) return data as Business;
  }
  const biz = getDemoDatabase().businesses.find((b) => b.id === businessId);
  if (!biz) return null;
  Object.assign(biz, patch, { updated_at: new Date().toISOString() });
  return biz;
}

export { DEMO_BUSINESS_ID, DEMO_BUSINESS_SLUG };

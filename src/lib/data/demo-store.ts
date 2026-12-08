import type {
  Appointment,
  Business,
  BusinessHour,
  ChatMessage,
  Conversation,
  FollowUpItem,
  IntegrationItem,
  KnowledgeBaseItem,
  Lead,
  NotificationItem,
  Service,
  StaffAvailability,
} from "@/types/domain";

export const DEMO_BUSINESS_ID = "11111111-1111-4111-8111-111111111111";
export const DEMO_BUSINESS_SLUG = "comfortpro-home-services";

function addDaysIso(daysOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  d.setUTCHours(hour + 5, minute, 0, 0); // Approx America/Chicago -> UTC
  return d.toISOString();
}

export interface DemoDatabase {
  businesses: Business[];
  services: Service[];
  businessHours: BusinessHour[];
  staffAvailability: StaffAvailability[];
  leads: Lead[];
  appointments: Appointment[];
  conversations: Conversation[];
  messages: ChatMessage[];
  knowledgeBase: KnowledgeBaseItem[];
  notifications: NotificationItem[];
  integrations: IntegrationItem[];
  followUps: FollowUpItem[];
  auditLogs: Array<{
    id: string;
    business_id: string;
    actor_type: string;
    action: string;
    entity_type: string;
    entity_id?: string;
    metadata: Record<string, unknown>;
    created_at: string;
  }>;
}

function createInitialDemoDatabase(): DemoDatabase {
  const now = new Date().toISOString();
  const biz: Business = {
    id: DEMO_BUSINESS_ID,
    slug: DEMO_BUSINESS_SLUG,
    name: "ComfortPro Home Services",
    industry: "hvac",
    tagline: "24/7 HVAC, Plumbing, Electrical & Home Care",
    description:
      "Licensed residential and light-commercial HVAC, plumbing, electrical, and deep-cleaning specialists serving Austin & Central Texas.",
    phone: "(512) 555-0190",
    email: "hello@comfortpro-demo.example.com",
    website: "https://comfortpro-demo.example.com",
    address: "4200 Congress Ave, Suite 210",
    city: "Austin",
    state: "TX",
    postal_code: "78704",
    country: "US",
    timezone: "America/Chicago",
    service_areas: [
      "78701",
      "78702",
      "78703",
      "78704",
      "78705",
      "78745",
      "78748",
      "78759",
    ],
    ai_receptionist_name: "Aria",
    ai_tone: "friendly_professional",
    custom_instructions:
      "Always verify the customer ZIP code is within our Austin service area (78701-78759). For gas leaks or active flooding, advise immediate shutoff and offer emergency escalation.",
    cancellation_policy:
      "Free cancellation or rescheduling up to 4 hours before the scheduled arrival window. Same-day cancellations may incur a $39 dispatch fee.",
    brand_color: "#3B82F6",
    widget_greeting:
      "Hi! I'm Aria, ComfortPro's 24/7 AI front desk. Need AC repair, plumbing, electrical, or cleaning help today?",
    approved_domains: ["localhost:3000", "homeserve-ai.netlify.app"],
    booking_buffer_minutes: 15,
    max_advance_days: 60,
    data_retention_days: 365,
    is_demo: true,
    created_at: now,
    updated_at: now,
  };

  const services: Service[] = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      business_id: DEMO_BUSINESS_ID,
      name: "AC Repair & Diagnostics",
      category: "hvac",
      description:
        "Complete central AC & heat pump diagnostic, refrigerant check, and electrical inspection.",
      duration_minutes: 90,
      price_min: 89,
      price_max: 249,
      price_label: "$89 diagnostic (waived with repair)",
      requires_address: true,
      is_active: true,
      sort_order: 1,
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      business_id: DEMO_BUSINESS_ID,
      name: "Seasonal HVAC Tune-Up",
      category: "hvac",
      description:
        "21-point cooling/heating performance tune-up, coil cleaning, and filter check.",
      duration_minutes: 60,
      price_min: 79,
      price_max: 129,
      price_label: "$79–$129",
      requires_address: true,
      is_active: true,
      sort_order: 2,
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      business_id: DEMO_BUSINESS_ID,
      name: "Emergency Leak & Pipe Repair",
      category: "plumbing",
      description:
        "Rapid leak detection, burst pipe isolation, and copper/PEX repair.",
      duration_minutes: 90,
      price_min: 120,
      price_max: 350,
      price_label: "$120–$350",
      requires_address: true,
      is_active: true,
      sort_order: 3,
    },
    {
      id: "22222222-2222-4222-8222-222222222204",
      business_id: DEMO_BUSINESS_ID,
      name: "Water Heater Service & Flush",
      category: "plumbing",
      description:
        "Tank & tankless water heater inspection, sediment flush, and thermostat calibration.",
      duration_minutes: 60,
      price_min: 110,
      price_max: 220,
      price_label: "$110–$220",
      requires_address: true,
      is_active: true,
      sort_order: 4,
    },
    {
      id: "22222222-2222-4222-8222-222222222205",
      business_id: DEMO_BUSINESS_ID,
      name: "Electrical Panel & Breaker Inspection",
      category: "electrical",
      description:
        "200A panel safety audit, breaker replacement, and surge protection check.",
      duration_minutes: 60,
      price_min: 95,
      price_max: 275,
      price_label: "$95–$275",
      requires_address: true,
      is_active: true,
      sort_order: 5,
    },
    {
      id: "22222222-2222-4222-8222-222222222206",
      business_id: DEMO_BUSINESS_ID,
      name: "Whole-Home Deep Cleaning",
      category: "cleaning",
      description:
        "Eco-friendly top-to-bottom residential deep clean by a 2-person vetted crew.",
      duration_minutes: 180,
      price_min: 180,
      price_max: 340,
      price_label: "$180–$340",
      requires_address: true,
      is_active: true,
      sort_order: 6,
    },
  ];

  const businessHours: BusinessHour[] = [
    { id: "bh-0", business_id: DEMO_BUSINESS_ID, day_of_week: 0, is_closed: true, open_time: "09:00:00", close_time: "14:00:00" },
    { id: "bh-1", business_id: DEMO_BUSINESS_ID, day_of_week: 1, is_closed: false, open_time: "08:00:00", close_time: "18:00:00" },
    { id: "bh-2", business_id: DEMO_BUSINESS_ID, day_of_week: 2, is_closed: false, open_time: "08:00:00", close_time: "18:00:00" },
    { id: "bh-3", business_id: DEMO_BUSINESS_ID, day_of_week: 3, is_closed: false, open_time: "08:00:00", close_time: "18:00:00" },
    { id: "bh-4", business_id: DEMO_BUSINESS_ID, day_of_week: 4, is_closed: false, open_time: "08:00:00", close_time: "18:00:00" },
    { id: "bh-5", business_id: DEMO_BUSINESS_ID, day_of_week: 5, is_closed: false, open_time: "08:00:00", close_time: "17:00:00" },
    { id: "bh-6", business_id: DEMO_BUSINESS_ID, day_of_week: 6, is_closed: false, open_time: "09:00:00", close_time: "15:00:00" },
  ];

  const staffAvailability: StaffAvailability[] = [
    {
      id: "staff-1",
      business_id: DEMO_BUSINESS_ID,
      staff_name: "Marcus Vance",
      staff_role: "Lead HVAC Technician",
      is_active: true,
      is_holiday: false,
    },
    {
      id: "staff-2",
      business_id: DEMO_BUSINESS_ID,
      staff_name: "Elena Rostova",
      staff_role: "Master Plumber",
      is_active: true,
      is_holiday: false,
    },
  ];

  const leads: Lead[] = [
    {
      id: "lead-101",
      business_id: DEMO_BUSINESS_ID,
      service_id: "22222222-2222-4222-8222-222222222201",
      customer_name: "Sarah Jenkins",
      customer_email: "sarah.jenkins@example.com",
      customer_phone: "(512) 555-0142",
      service_requested: "AC Repair & Diagnostics",
      postal_code: "78704",
      address: "1804 S Lamar Blvd, Austin, TX 78704",
      urgency: "high",
      status: "booked",
      source: "ai_chat",
      estimated_value: 240,
      qualification_summary: "Central AC blowing warm air; confirmed in ZIP 78704.",
      follow_up_notes: "Scheduled morning arrival window.",
      created_at: addDaysIso(-2, 10),
      updated_at: addDaysIso(-2, 10),
    },
    {
      id: "lead-102",
      business_id: DEMO_BUSINESS_ID,
      service_id: "22222222-2222-4222-8222-222222222203",
      customer_name: "David Morales",
      customer_email: "d.morales@example.com",
      customer_phone: "(512) 555-0188",
      service_requested: "Emergency Leak & Pipe Repair",
      postal_code: "78702",
      address: "912 E 6th St, Austin, TX 78702",
      urgency: "emergency",
      status: "qualified",
      source: "embed_widget",
      estimated_value: 320,
      qualification_summary: "Slow drip under kitchen sink cabinet; asked for afternoon availability.",
      created_at: addDaysIso(-1, 14),
      updated_at: addDaysIso(-1, 14),
    },
    {
      id: "lead-103",
      business_id: DEMO_BUSINESS_ID,
      service_id: "22222222-2222-4222-8222-222222222206",
      customer_name: "Priya Nair",
      customer_email: "priya.nair@example.com",
      customer_phone: "(512) 555-0164",
      service_requested: "Whole-Home Deep Cleaning",
      postal_code: "78759",
      urgency: "normal",
      status: "new",
      source: "ai_chat",
      estimated_value: 290,
      qualification_summary: "3-bedroom home move-out clean inquiry.",
      created_at: addDaysIso(0, 9),
      updated_at: addDaysIso(0, 9),
    },
    {
      id: "lead-104",
      business_id: DEMO_BUSINESS_ID,
      service_id: "22222222-2222-4222-8222-222222222205",
      customer_name: "Liam O'Connor",
      customer_email: "liam.oconnor@example.com",
      customer_phone: "(512) 555-0119",
      service_requested: "Electrical Panel & Breaker Inspection",
      postal_code: "78745",
      urgency: "normal",
      status: "converted",
      source: "voice_ai",
      estimated_value: 265,
      qualification_summary: "200A breaker tripping when EV charger runs.",
      created_at: addDaysIso(-5, 11),
      updated_at: addDaysIso(-4, 15),
    },
    {
      id: "lead-105",
      business_id: DEMO_BUSINESS_ID,
      service_id: "22222222-2222-4222-8222-222222222202",
      customer_name: "Hannah Al-Mansoor",
      customer_email: "hannah.m@example.com",
      customer_phone: "(512) 555-0177",
      service_requested: "Seasonal HVAC Tune-Up",
      postal_code: "78703",
      urgency: "low",
      status: "contacted",
      source: "ai_chat",
      estimated_value: 119,
      qualification_summary: "Interested in annual maintenance plan for 2 units.",
      created_at: addDaysIso(-1, 16),
      updated_at: addDaysIso(-1, 16),
    },
  ];

  const appointments: Appointment[] = [
    {
      id: "appt-201",
      business_id: DEMO_BUSINESS_ID,
      lead_id: "lead-101",
      service_id: "22222222-2222-4222-8222-222222222201",
      confirmation_code: "HS-8492A",
      customer_name: "Sarah Jenkins",
      customer_email: "sarah.jenkins@example.com",
      customer_phone: "(512) 555-0142",
      service_name: "AC Repair & Diagnostics",
      address: "1804 S Lamar Blvd, Austin, TX 78704",
      notes: "Gate code #4412",
      assigned_staff: "Marcus Vance",
      start_time: addDaysIso(1, 9, 0),
      end_time: addDaysIso(1, 10, 30),
      status: "confirmed",
      created_at: addDaysIso(-2, 10),
      updated_at: addDaysIso(-2, 10),
    },
    {
      id: "appt-202",
      business_id: DEMO_BUSINESS_ID,
      service_id: "22222222-2222-4222-8222-222222222204",
      confirmation_code: "HS-3107B",
      customer_name: "Daniel Kim",
      customer_email: "daniel.kim@example.com",
      customer_phone: "(512) 555-0133",
      service_name: "Water Heater Service & Flush",
      address: "305 Barton Springs Rd, Austin, TX 78704",
      assigned_staff: "Elena Rostova",
      start_time: addDaysIso(1, 13, 0),
      end_time: addDaysIso(1, 14, 0),
      status: "confirmed",
      created_at: addDaysIso(-1, 11),
      updated_at: addDaysIso(-1, 11),
    },
    {
      id: "appt-203",
      business_id: DEMO_BUSINESS_ID,
      lead_id: "lead-104",
      service_id: "22222222-2222-4222-8222-222222222205",
      confirmation_code: "HS-9921C",
      customer_name: "Liam O'Connor",
      customer_email: "liam.oconnor@example.com",
      customer_phone: "(512) 555-0119",
      service_name: "Electrical Panel & Breaker Inspection",
      address: "4409 Manchaca Rd, Austin, TX 78745",
      assigned_staff: "Marcus Vance",
      start_time: addDaysIso(-3, 10, 0),
      end_time: addDaysIso(-3, 11, 0),
      status: "completed",
      created_at: addDaysIso(-5, 11),
      updated_at: addDaysIso(-3, 12),
    },
    {
      id: "appt-204",
      business_id: DEMO_BUSINESS_ID,
      service_id: "22222222-2222-4222-8222-222222222202",
      confirmation_code: "HS-5510D",
      customer_name: "Claire Bennett",
      customer_email: "claire.b@example.com",
      customer_phone: "(512) 555-0155",
      service_name: "Seasonal HVAC Tune-Up",
      address: "2210 Guadalupe St, Austin, TX 78705",
      start_time: addDaysIso(-1, 15, 0),
      end_time: addDaysIso(-1, 16, 0),
      status: "cancelled",
      notes: "Customer rescheduled for next month",
      created_at: addDaysIso(-4, 9),
      updated_at: addDaysIso(-2, 14),
    },
  ];

  const conversations: Conversation[] = [
    {
      id: "conv-301",
      business_id: DEMO_BUSINESS_ID,
      lead_id: "lead-101",
      session_token: "demo-session-sarah",
      channel: "web_chat",
      intent: "book_appointment",
      status: "resolved",
      handoff_requested: false,
      customer_name: "Sarah Jenkins",
      customer_email: "sarah.jenkins@example.com",
      customer_phone: "(512) 555-0142",
      created_at: addDaysIso(-2, 10),
      updated_at: addDaysIso(-2, 10),
    },
    {
      id: "conv-302",
      business_id: DEMO_BUSINESS_ID,
      lead_id: "lead-102",
      session_token: "demo-session-david",
      channel: "embed_widget",
      intent: "emergency_escalation",
      status: "escalated",
      handoff_requested: true,
      handoff_reason: "Customer requested priority callback for active under-sink leak.",
      customer_name: "David Morales",
      customer_email: "d.morales@example.com",
      customer_phone: "(512) 555-0188",
      created_at: addDaysIso(-1, 14),
      updated_at: addDaysIso(-1, 14),
    },
  ];

  const messages: ChatMessage[] = [
    {
      id: "msg-1",
      conversation_id: "conv-301",
      business_id: DEMO_BUSINESS_ID,
      role: "user",
      content: "Hi, my AC is blowing warm air. Can someone come out tomorrow?",
      created_at: addDaysIso(-2, 10),
    },
    {
      id: "msg-2",
      conversation_id: "conv-301",
      business_id: DEMO_BUSINESS_ID,
      role: "assistant",
      content:
        "I can certainly help arrange an AC Repair & Diagnostics visit! Could you share your ZIP code so I can confirm you're in our Austin service area?",
      created_at: addDaysIso(-2, 10),
    },
    {
      id: "msg-3",
      conversation_id: "conv-301",
      business_id: DEMO_BUSINESS_ID,
      role: "user",
      content: "78704. Tomorrow morning at 9 AM works if available.",
      created_at: addDaysIso(-2, 10),
    },
    {
      id: "msg-4",
      conversation_id: "conv-301",
      business_id: DEMO_BUSINESS_ID,
      role: "assistant",
      content:
        "Great news—78704 is in our primary Austin zone and 9:00 AM tomorrow is open! Your booking is confirmed under code HS-8492A.",
      created_at: addDaysIso(-2, 10),
    },
  ];

  const knowledgeBase: KnowledgeBaseItem[] = [
    {
      id: "kb-1",
      business_id: DEMO_BUSINESS_ID,
      category: "location",
      title: "Service Area & ZIP Codes",
      content:
        "ComfortPro serves Greater Austin, TX including ZIP codes 78701, 78702, 78703, 78704, 78705, 78745, 78748, and 78759. Same-day dispatch is available for requests booked before 2:00 PM.",
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: "kb-2",
      business_id: DEMO_BUSINESS_ID,
      category: "pricing",
      title: "Diagnostic Fee Policy",
      content:
        "Our standard diagnostic visit is $89 for HVAC and $95 for Electrical, which is 100% waived when you approve the recommended repair during the same visit.",
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: "kb-3",
      business_id: DEMO_BUSINESS_ID,
      category: "policy",
      title: "Warranty & Satisfaction Guarantee",
      content:
        "All ComfortPro repairs include a 12-month workmanship warranty and manufacturer parts warranty. Technicians are licensed, background-checked, and insured.",
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: "kb-4",
      business_id: DEMO_BUSINESS_ID,
      category: "faq",
      title: "Emergency After-Hours Support",
      content:
        "For active water leaks, no-cooling emergencies above 95°F, or electrical hazards, Aria can escalate directly to our on-call dispatch coordinator.",
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: "notif-1",
      business_id: DEMO_BUSINESS_ID,
      type: "human_handoff",
      title: "Human Handoff Requested",
      message: "David Morales (78702) requested an emergency plumbing callback.",
      is_read: false,
      related_entity_id: "conv-302",
      created_at: addDaysIso(-1, 14),
    },
    {
      id: "notif-2",
      business_id: DEMO_BUSINESS_ID,
      type: "booking_confirmed",
      title: "New Appointment Confirmed",
      message: "Sarah Jenkins booked AC Repair & Diagnostics (HS-8492A).",
      is_read: true,
      related_entity_id: "appt-201",
      created_at: addDaysIso(-2, 10),
    },
  ];

  const integrations: IntegrationItem[] = [
    {
      id: "int-1",
      business_id: DEMO_BUSINESS_ID,
      provider: "google_calendar",
      status: process.env.GOOGLE_CLIENT_ID && !process.env.GOOGLE_CLIENT_ID.includes("your-google") ? "connected" : "disconnected",
      config: { calendarId: "primary", note: "Syncs confirmed bookings to Google Calendar" },
    },
    {
      id: "int-2",
      business_id: DEMO_BUSINESS_ID,
      provider: "resend_email",
      status: process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes("your-resend") ? "connected" : "disconnected",
      config: { note: "Sends booking confirmations & 24h reminders" },
    },
    {
      id: "int-3",
      business_id: DEMO_BUSINESS_ID,
      provider: "hubspot",
      status: process.env.HUBSPOT_ACCESS_TOKEN ? "connected" : "disconnected",
      config: { note: "Optional CRM lead sync" },
    },
    {
      id: "int-4",
      business_id: DEMO_BUSINESS_ID,
      provider: "whatsapp",
      status: process.env.WHATSAPP_ACCESS_TOKEN ? "connected" : "disconnected",
      config: { note: "Optional WhatsApp Business Cloud API" },
    },
    {
      id: "int-5",
      business_id: DEMO_BUSINESS_ID,
      provider: "vapi",
      status: process.env.VAPI_API_KEY ? "connected" : "disconnected",
      config: { note: "Optional PSTN Voice AI telephony" },
    },
    {
      id: "int-6",
      business_id: DEMO_BUSINESS_ID,
      provider: "retell",
      status: process.env.RETELL_API_KEY ? "connected" : "disconnected",
      config: { note: "Optional PSTN Voice AI telephony" },
    },
    {
      id: "int-7",
      business_id: DEMO_BUSINESS_ID,
      provider: "twilio",
      status: process.env.TWILIO_ACCOUNT_SID ? "connected" : "disconnected",
      config: { note: "Optional SMS & voice trunking" },
    },
  ];

  const followUps: FollowUpItem[] = [
    {
      id: "fu-1",
      business_id: DEMO_BUSINESS_ID,
      lead_id: "lead-105",
      channel: "email",
      status: "pending",
      scheduled_for: addDaysIso(1, 10),
      subject: "Your Seasonal HVAC Tune-Up Quote — ComfortPro",
      message_body:
        "Hi Hannah, thanks for reaching out to ComfortPro! We have morning tune-up slots open this week for your two units. Reply here or book directly anytime.",
      retry_count: 0,
      created_at: addDaysIso(-1, 16),
    },
  ];

  return {
    businesses: [biz],
    services,
    businessHours,
    staffAvailability,
    leads,
    appointments,
    conversations,
    messages,
    knowledgeBase,
    notifications,
    integrations,
    followUps,
    auditLogs: [],
  };
}

const globalForDemo = globalThis as unknown as { __homeserveDemoDb?: DemoDatabase };

export function getDemoDatabase(): DemoDatabase {
  if (!globalForDemo.__homeserveDemoDb) {
    globalForDemo.__homeserveDemoDb = createInitialDemoDatabase();
  }
  return globalForDemo.__homeserveDemoDb;
}

export function resetDemoDatabase(): void {
  globalForDemo.__homeserveDemoDb = createInitialDemoDatabase();
}

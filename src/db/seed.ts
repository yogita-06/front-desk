import "dotenv/config";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export const DEMO_BUSINESS_ID = "11111111-1111-4111-8111-111111111111";
export const DEMO_OWNER_ID = "99999999-9999-4999-8999-999999999901";

function addDays(daysOffset: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  d.setUTCHours(hour + 5, minute, 0, 0);
  return d;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to seed.");
  }

  const sql = postgres(databaseUrl, { ssl: "require", max: 1 });
  const db = drizzle(sql, { schema });

  // 1. Seed ComfortPro Demo Business
  await db
    .insert(schema.businesses)
    .values({
      id: DEMO_BUSINESS_ID,
      slug: "comfortpro-home-services",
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
      postalCode: "78704",
      country: "US",
      timezone: "America/Chicago",
      serviceAreas: [
        "78701",
        "78702",
        "78703",
        "78704",
        "78705",
        "78745",
        "78748",
        "78759",
      ],
      aiReceptionistName: "Aria",
      aiTone: "friendly_professional",
      customInstructions:
        "Always verify the customer ZIP code is within our Austin service area (78701-78759). For gas leaks or active flooding, advise immediate shutoff and offer emergency escalation.",
      cancellationPolicy:
        "Free cancellation or rescheduling up to 4 hours before the scheduled arrival window. Same-day cancellations may incur a $39 dispatch fee.",
      brandColor: "#3B82F6",
      widgetGreeting:
        "Hi! I'm Aria, ComfortPro's 24/7 AI front desk. Need AC repair, plumbing, electrical, or cleaning help today?",
      approvedDomains: ["localhost:3000", "homeserve-ai.netlify.app"],
      bookingBufferMinutes: 15,
      isDemo: true,
    })
    .onConflictDoNothing();

  // 2. Seed Demo Owner Profile & Membership (for PostgreSQL Auth testing)
  const demoPasswordHash = await bcrypt.hash("ComfortProDemo!2026", 10);
  await db
    .insert(schema.profiles)
    .values({
      id: DEMO_OWNER_ID,
      fullName: "ComfortPro Demo Owner",
      email: "demo@comfortpro-demo.example.com",
      passwordHash: demoPasswordHash,
    })
    .onConflictDoNothing();

  await db
    .insert(schema.businessMembers)
    .values({
      businessId: DEMO_BUSINESS_ID,
      userId: DEMO_OWNER_ID,
      role: "owner",
    })
    .onConflictDoNothing();

  // 3. Seed Business Hours
  const hoursData = [
    { dayOfWeek: 0, isClosed: true, openTime: "09:00:00", closeTime: "14:00:00" },
    { dayOfWeek: 1, isClosed: false, openTime: "08:00:00", closeTime: "18:00:00" },
    { dayOfWeek: 2, isClosed: false, openTime: "08:00:00", closeTime: "18:00:00" },
    { dayOfWeek: 3, isClosed: false, openTime: "08:00:00", closeTime: "18:00:00" },
    { dayOfWeek: 4, isClosed: false, openTime: "08:00:00", closeTime: "18:00:00" },
    { dayOfWeek: 5, isClosed: false, openTime: "08:00:00", closeTime: "17:00:00" },
    { dayOfWeek: 6, isClosed: false, openTime: "09:00:00", closeTime: "15:00:00" },
  ];
  for (const h of hoursData) {
    await db
      .insert(schema.businessHours)
      .values({ businessId: DEMO_BUSINESS_ID, ...h })
      .onConflictDoNothing();
  }

  // 4. Seed Services
  const serviceRows = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      businessId: DEMO_BUSINESS_ID,
      name: "AC Repair & Diagnostics",
      category: "hvac",
      description:
        "Complete central AC & heat pump diagnostic, refrigerant check, and electrical inspection.",
      durationMinutes: 90,
      priceMin: "89.00",
      priceMax: "249.00",
      priceLabel: "$89 diagnostic (waived with repair)",
      requiresAddress: true,
      isActive: true,
      sortOrder: 1,
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      businessId: DEMO_BUSINESS_ID,
      name: "Seasonal HVAC Tune-Up",
      category: "hvac",
      description:
        "21-point cooling/heating performance tune-up, coil cleaning, and filter check.",
      durationMinutes: 60,
      priceMin: "79.00",
      priceMax: "129.00",
      priceLabel: "$79–$129",
      requiresAddress: true,
      isActive: true,
      sortOrder: 2,
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      businessId: DEMO_BUSINESS_ID,
      name: "Emergency Leak & Pipe Repair",
      category: "plumbing",
      description:
        "Rapid leak detection, burst pipe isolation, and copper/PEX repair.",
      durationMinutes: 90,
      priceMin: "120.00",
      priceMax: "350.00",
      priceLabel: "$120–$350",
      requiresAddress: true,
      isActive: true,
      sortOrder: 3,
    },
    {
      id: "22222222-2222-4222-8222-222222222204",
      businessId: DEMO_BUSINESS_ID,
      name: "Water Heater Service & Flush",
      category: "plumbing",
      description:
        "Tank & tankless water heater inspection, sediment flush, and thermostat calibration.",
      durationMinutes: 60,
      priceMin: "110.00",
      priceMax: "220.00",
      priceLabel: "$110–$220",
      requiresAddress: true,
      isActive: true,
      sortOrder: 4,
    },
    {
      id: "22222222-2222-4222-8222-222222222205",
      businessId: DEMO_BUSINESS_ID,
      name: "Electrical Panel & Breaker Inspection",
      category: "electrical",
      description:
        "200A panel safety audit, breaker replacement, and surge protection check.",
      durationMinutes: 60,
      priceMin: "95.00",
      priceMax: "275.00",
      priceLabel: "$95–$275",
      requiresAddress: true,
      isActive: true,
      sortOrder: 5,
    },
    {
      id: "22222222-2222-4222-8222-222222222206",
      businessId: DEMO_BUSINESS_ID,
      name: "Whole-Home Deep Cleaning",
      category: "cleaning",
      description:
        "Eco-friendly top-to-bottom residential deep clean by a 2-person vetted crew.",
      durationMinutes: 180,
      priceMin: "180.00",
      priceMax: "340.00",
      priceLabel: "$180–$340",
      requiresAddress: true,
      isActive: true,
      sortOrder: 6,
    },
  ];
  for (const s of serviceRows) {
    await db.insert(schema.services).values(s).onConflictDoNothing();
  }

  // 5. Seed Knowledge Base
  const kbRows = [
    {
      id: "33333333-3333-4333-8333-333333333301",
      businessId: DEMO_BUSINESS_ID,
      category: "location",
      title: "Service Area & ZIP Codes",
      content:
        "ComfortPro serves Greater Austin, TX including ZIP codes 78701, 78702, 78703, 78704, 78705, 78745, 78748, and 78759. Same-day dispatch is available for requests booked before 2:00 PM.",
      isActive: true,
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      businessId: DEMO_BUSINESS_ID,
      category: "pricing",
      title: "Diagnostic Fee Policy",
      content:
        "Our standard diagnostic visit is $89 for HVAC and $95 for Electrical, which is 100% waived when you approve the recommended repair during the same visit.",
      isActive: true,
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      businessId: DEMO_BUSINESS_ID,
      category: "policy",
      title: "Warranty & Satisfaction Guarantee",
      content:
        "All ComfortPro repairs include a 12-month workmanship warranty and manufacturer parts warranty. Technicians are licensed, background-checked, and insured.",
      isActive: true,
    },
    {
      id: "33333333-3333-4333-8333-333333333304",
      businessId: DEMO_BUSINESS_ID,
      category: "faq",
      title: "Emergency After-Hours Support",
      content:
        "For active water leaks, no-cooling emergencies above 95°F, or electrical hazards, Aria can escalate directly to our on-call dispatch coordinator.",
      isActive: true,
    },
  ];
  for (const kb of kbRows) {
    await db.insert(schema.knowledgeBase).values(kb).onConflictDoNothing();
  }

  // 6. Seed Leads
  const leadRows = [
    {
      id: "44444444-4444-4444-8444-444444444401",
      businessId: DEMO_BUSINESS_ID,
      serviceId: "22222222-2222-4222-8222-222222222201",
      customerName: "Sarah Jenkins",
      customerEmail: "sarah.jenkins@example.com",
      customerPhone: "(512) 555-0142",
      serviceRequested: "AC Repair & Diagnostics",
      postalCode: "78704",
      address: "1804 S Lamar Blvd, Austin, TX 78704",
      urgency: "high",
      status: "booked",
      source: "ai_chat",
      estimatedValue: "240.00",
      qualificationSummary: "Central AC blowing warm air; confirmed in ZIP 78704.",
      followUpNotes: "Scheduled morning arrival window.",
    },
    {
      id: "44444444-4444-4444-8444-444444444402",
      businessId: DEMO_BUSINESS_ID,
      serviceId: "22222222-2222-4222-8222-222222222203",
      customerName: "David Morales",
      customerEmail: "d.morales@example.com",
      customerPhone: "(512) 555-0188",
      serviceRequested: "Emergency Leak & Pipe Repair",
      postalCode: "78702",
      address: "912 E 6th St, Austin, TX 78702",
      urgency: "emergency",
      status: "qualified",
      source: "embed_widget",
      estimatedValue: "320.00",
      qualificationSummary: "Slow drip under kitchen sink cabinet; asked for afternoon availability.",
    },
    {
      id: "44444444-4444-4444-8444-444444444403",
      businessId: DEMO_BUSINESS_ID,
      serviceId: "22222222-2222-4222-8222-222222222206",
      customerName: "Priya Nair",
      customerEmail: "priya.nair@example.com",
      customerPhone: "(512) 555-0164",
      serviceRequested: "Whole-Home Deep Cleaning",
      postalCode: "78759",
      urgency: "normal",
      status: "new",
      source: "ai_chat",
      estimatedValue: "290.00",
      qualificationSummary: "3-bedroom home move-out clean inquiry.",
    },
    {
      id: "44444444-4444-4444-8444-444444444404",
      businessId: DEMO_BUSINESS_ID,
      serviceId: "22222222-2222-4222-8222-222222222205",
      customerName: "Liam O'Connor",
      customerEmail: "liam.oconnor@example.com",
      customerPhone: "(512) 555-0119",
      serviceRequested: "Electrical Panel & Breaker Inspection",
      postalCode: "78745",
      urgency: "normal",
      status: "converted",
      source: "voice_ai",
      estimatedValue: "265.00",
      qualificationSummary: "200A breaker tripping when EV charger runs.",
    },
  ];
  for (const l of leadRows) {
    await db.insert(schema.leads).values(l).onConflictDoNothing();
  }

  // 7. Seed Appointments
  const apptRows = [
    {
      id: "55555555-5555-4555-8555-555555555501",
      businessId: DEMO_BUSINESS_ID,
      leadId: "44444444-4444-4444-8444-444444444401",
      serviceId: "22222222-2222-4222-8222-222222222201",
      confirmationCode: "HS-8492A",
      customerName: "Sarah Jenkins",
      customerEmail: "sarah.jenkins@example.com",
      customerPhone: "(512) 555-0142",
      serviceName: "AC Repair & Diagnostics",
      address: "1804 S Lamar Blvd, Austin, TX 78704",
      notes: "Gate code #4412",
      assignedStaff: "Marcus Vance",
      startTime: addDays(1, 9, 0),
      endTime: addDays(1, 10, 30),
      status: "confirmed",
    },
    {
      id: "55555555-5555-4555-8555-555555555502",
      businessId: DEMO_BUSINESS_ID,
      serviceId: "22222222-2222-4222-8222-222222222204",
      confirmationCode: "HS-3107B",
      customerName: "Daniel Kim",
      customerEmail: "daniel.kim@example.com",
      customerPhone: "(512) 555-0133",
      serviceName: "Water Heater Service & Flush",
      address: "305 Barton Springs Rd, Austin, TX 78704",
      assignedStaff: "Elena Rostova",
      startTime: addDays(1, 13, 0),
      endTime: addDays(1, 14, 0),
      status: "confirmed",
    },
    {
      id: "55555555-5555-4555-8555-555555555503",
      businessId: DEMO_BUSINESS_ID,
      leadId: "44444444-4444-4444-8444-444444444404",
      serviceId: "22222222-2222-4222-8222-222222222205",
      confirmationCode: "HS-9921C",
      customerName: "Liam O'Connor",
      customerEmail: "liam.oconnor@example.com",
      customerPhone: "(512) 555-0119",
      serviceName: "Electrical Panel & Breaker Inspection",
      address: "4409 Manchaca Rd, Austin, TX 78745",
      assignedStaff: "Marcus Vance",
      startTime: addDays(-3, 10, 0),
      endTime: addDays(-3, 11, 0),
      status: "completed",
    },
  ];
  for (const a of apptRows) {
    await db.insert(schema.appointments).values(a).onConflictDoNothing();
  }

  // 8. Seed Conversations & Messages
  await db
    .insert(schema.conversations)
    .values({
      id: "66666666-6666-4666-8666-666666666601",
      businessId: DEMO_BUSINESS_ID,
      leadId: "44444444-4444-4444-8444-444444444401",
      sessionToken: "demo-session-sarah",
      channel: "web_chat",
      intent: "book_appointment",
      status: "resolved",
      handoffRequested: false,
      customerName: "Sarah Jenkins",
      customerEmail: "sarah.jenkins@example.com",
      customerPhone: "(512) 555-0142",
    })
    .onConflictDoNothing();

  const msgRows = [
    {
      id: "77777777-7777-4777-8777-777777777701",
      conversationId: "66666666-6666-4666-8666-666666666601",
      businessId: DEMO_BUSINESS_ID,
      role: "user",
      content: "Hi, my AC is blowing warm air. Can someone come out tomorrow?",
    },
    {
      id: "77777777-7777-4777-8777-777777777702",
      conversationId: "66666666-6666-4666-8666-666666666601",
      businessId: DEMO_BUSINESS_ID,
      role: "assistant",
      content:
        "I can certainly help arrange an AC Repair & Diagnostics visit! Could you share your ZIP code so I can confirm you're in our Austin service area?",
    },
  ];
  for (const m of msgRows) {
    await db.insert(schema.messages).values(m).onConflictDoNothing();
  }

  // 9. Seed Notifications & Integrations
  await db
    .insert(schema.notifications)
    .values({
      id: "88888888-8888-4888-8888-888888888801",
      businessId: DEMO_BUSINESS_ID,
      type: "booking_confirmed",
      title: "New Appointment Confirmed",
      message: "Sarah Jenkins booked AC Repair & Diagnostics (HS-8492A).",
      isRead: false,
    })
    .onConflictDoNothing();

  const integrationRows = [
    {
      businessId: DEMO_BUSINESS_ID,
      provider: "google_calendar",
      status: "disconnected",
      config: { note: "Connect Google OAuth credentials in .env" },
    },
    {
      businessId: DEMO_BUSINESS_ID,
      provider: "resend_email",
      status: "disconnected",
      config: { note: "Add RESEND_API_KEY in .env" },
    },
    {
      businessId: DEMO_BUSINESS_ID,
      provider: "hubspot",
      status: "disconnected",
      config: { note: "Optional CRM sync" },
    },
    {
      businessId: DEMO_BUSINESS_ID,
      provider: "whatsapp",
      status: "disconnected",
      config: { note: "Optional WhatsApp Business Cloud API" },
    },
    {
      businessId: DEMO_BUSINESS_ID,
      provider: "vapi",
      status: "disconnected",
      config: { note: "Optional Voice Telephony" },
    },
    {
      businessId: DEMO_BUSINESS_ID,
      provider: "retell",
      status: "disconnected",
      config: { note: "Optional Voice Telephony" },
    },
  ];
  for (const intg of integrationRows) {
    await db.insert(schema.integrations).values(intg).onConflictDoNothing();
  }

  console.log("Seeded ComfortPro Home Services into Neon PostgreSQL.");
  await sql.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

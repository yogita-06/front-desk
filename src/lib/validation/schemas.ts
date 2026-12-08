import { z } from "zod";

export const chatRequestSchema = z.object({
  businessSlug: z.string().min(1).max(100).default("comfortpro-home-services"),
  sessionToken: z.string().min(4).max(128),
  channel: z.enum(["web_chat", "embed_widget", "voice_ai", "whatsapp"]).default("web_chat"),
  message: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(30)
    .optional(),
});

export const availabilityQuerySchema = z.object({
  businessId: z.string().uuid().optional(),
  businessSlug: z.string().min(1).max(100).optional(),
  serviceId: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
});

export const createLeadSchema = z.object({
  businessId: z.string().uuid().optional(),
  customerName: z.string().min(2).max(120),
  customerEmail: z.string().email().optional().or(z.literal("")),
  customerPhone: z.string().min(7).max(30).optional().or(z.literal("")),
  serviceRequested: z.string().min(2).max(150).optional(),
  postalCode: z.string().max(20).optional(),
  address: z.string().max(300).optional(),
  urgency: z.enum(["low", "normal", "high", "emergency"]).default("normal"),
  source: z.enum(["ai_chat", "embed_widget", "voice_ai", "manual", "web_form"]).default("ai_chat"),
  qualificationSummary: z.string().max(1000).optional(),
  estimatedValue: z.number().min(0).max(100000).optional(),
});

export const updateLeadSchema = z.object({
  status: z.enum(["new", "contacted", "qualified", "booked", "converted", "lost"]).optional(),
  followUpNotes: z.string().max(2000).optional(),
  estimatedValue: z.number().min(0).max(100000).optional(),
});

export const bookAppointmentSchema = z.object({
  businessId: z.string().uuid().optional(),
  serviceId: z.string().uuid().optional(),
  serviceName: z.string().min(2).max(150),
  customerName: z.string().min(2).max(120),
  customerEmail: z.string().email("Valid email is required").optional().or(z.literal("")),
  customerPhone: z.string().min(7, "Valid phone number is required"),
  address: z.string().max(300).optional(),
  notes: z.string().max(1000).optional(),
  startTime: z.string().datetime({ offset: true }),
  endTime: z.string().datetime({ offset: true }).optional(),
  confirmedByCustomer: z.boolean().refine((v) => v === true, {
    message: "Customer confirmation is required before booking.",
  }),
  idempotencyKey: z.string().max(128).optional(),
});

export const rescheduleAppointmentSchema = z.object({
  appointmentId: z.string().uuid().optional(),
  confirmationCode: z.string().min(4).max(32).optional(),
  newStartTime: z.string().datetime({ offset: true }),
  newEndTime: z.string().datetime({ offset: true }).optional(),
  confirmedByCustomer: z.boolean().refine((v) => v === true, {
    message: "Customer confirmation is required before rescheduling.",
  }),
});

export const cancelAppointmentSchema = z.object({
  appointmentId: z.string().uuid().optional(),
  confirmationCode: z.string().min(4).max(32).optional(),
  reason: z.string().max(500).optional(),
  confirmedByCustomer: z.boolean().refine((v) => v === true, {
    message: "Customer confirmation is required before cancelling.",
  }),
});

export const humanSupportSchema = z.object({
  businessId: z.string().uuid().optional(),
  sessionToken: z.string().max(128).optional(),
  customerName: z.string().max(120).optional(),
  customerContact: z.string().max(150).optional(),
  reason: z.string().min(3).max(1000),
  urgency: z.enum(["normal", "high", "emergency"]).default("high"),
});

export const knowledgeBaseItemSchema = z.object({
  category: z.enum(["faq", "policy", "service_info", "pricing", "location", "general"]),
  title: z.string().min(2).max(160),
  content: z.string().min(5).max(3000),
  isActive: z.boolean().default(true),
});

export const businessSettingsSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  tagline: z.string().max(200).optional(),
  phone: z.string().max(30).optional(),
  email: z.string().email().optional().or(z.literal("")),
  timezone: z.string().min(2).max(64).optional(),
  aiReceptionistName: z.string().min(1).max(60).optional(),
  aiTone: z.enum(["friendly_professional", "warm_concise", "formal_executive"]).optional(),
  customInstructions: z.string().max(2000).optional(),
  cancellationPolicy: z.string().max(1000).optional(),
  brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  widgetGreeting: z.string().max(300).optional(),
  bookingBufferMinutes: z.number().int().min(0).max(180).optional(),
  approvedDomains: z.array(z.string().max(200)).max(20).optional(),
});

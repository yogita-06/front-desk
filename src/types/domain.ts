export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "booked"
  | "converted"
  | "lost";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "rescheduled"
  | "no_show";

export type ConversationStatus = "active" | "resolved" | "escalated" | "archived";

export type AITone = "friendly_professional" | "warm_concise" | "formal_executive";

export interface Business {
  id: string;
  slug: string;
  name: string;
  industry: string;
  tagline?: string | null;
  description?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country: string;
  timezone: string;
  service_areas: string[];
  ai_receptionist_name: string;
  ai_tone: AITone;
  custom_instructions?: string | null;
  cancellation_policy?: string | null;
  brand_color: string;
  widget_greeting: string;
  approved_domains: string[];
  booking_buffer_minutes: number;
  max_advance_days: number;
  data_retention_days: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  business_id: string;
  name: string;
  category: string;
  description?: string | null;
  duration_minutes: number;
  price_min?: number | null;
  price_max?: number | null;
  price_label?: string | null;
  requires_address: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface BusinessHour {
  id: string;
  business_id: string;
  day_of_week: number; // 0 = Sunday .. 6 = Saturday
  is_closed: boolean;
  open_time: string; // HH:MM:SS
  close_time: string;
}

export interface StaffAvailability {
  id: string;
  business_id: string;
  staff_name: string;
  staff_role: string;
  is_active: boolean;
  blocked_date?: string | null; // YYYY-MM-DD
  blocked_start_time?: string | null;
  blocked_end_time?: string | null;
  is_holiday: boolean;
  reason?: string | null;
}

export interface Lead {
  id: string;
  business_id: string;
  customer_id?: string | null;
  service_id?: string | null;
  customer_name: string;
  customer_email?: string | null;
  customer_phone?: string | null;
  service_requested?: string | null;
  postal_code?: string | null;
  address?: string | null;
  urgency: "low" | "normal" | "high" | "emergency";
  status: LeadStatus;
  source: "ai_chat" | "embed_widget" | "voice_ai" | "manual" | "web_form";
  estimated_value?: number | null;
  follow_up_notes?: string | null;
  qualification_summary?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Appointment {
  id: string;
  business_id: string;
  customer_id?: string | null;
  lead_id?: string | null;
  service_id?: string | null;
  confirmation_code: string;
  customer_name: string;
  customer_email?: string | null;
  customer_phone?: string | null;
  service_name: string;
  address?: string | null;
  notes?: string | null;
  assigned_staff?: string | null;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  google_calendar_event_id?: string | null;
  reminder_sent_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  business_id: string;
  customer_id?: string | null;
  lead_id?: string | null;
  session_token: string;
  channel: "web_chat" | "embed_widget" | "voice_ai" | "whatsapp";
  intent?: string | null;
  status: ConversationStatus;
  handoff_requested: boolean;
  handoff_reason?: string | null;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  business_id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  tool_calls?: Record<string, unknown>[] | null;
  created_at: string;
}

export interface KnowledgeBaseItem {
  id: string;
  business_id: string;
  category: "faq" | "policy" | "service_info" | "pricing" | "location" | "general";
  title: string;
  content: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  business_id: string;
  type:
    | "new_lead"
    | "booking_confirmed"
    | "booking_cancelled"
    | "booking_rescheduled"
    | "human_handoff"
    | "reminder_sent"
    | "system";
  title: string;
  message: string;
  is_read: boolean;
  related_entity_id?: string | null;
  created_at: string;
}

export interface IntegrationItem {
  id: string;
  business_id: string;
  provider:
    | "google_calendar"
    | "hubspot"
    | "resend_email"
    | "whatsapp"
    | "vapi"
    | "retell"
    | "twilio"
    | "webhook";
  status: "connected" | "disconnected" | "error" | "pending";
  config: Record<string, unknown>;
  last_synced_at?: string | null;
}

export interface FollowUpItem {
  id: string;
  business_id: string;
  lead_id?: string | null;
  customer_id?: string | null;
  channel: "email" | "sms" | "phone" | "manual";
  status: "pending" | "approved" | "sent" | "cancelled" | "failed";
  scheduled_for: string;
  subject?: string | null;
  message_body: string;
  sent_at?: string | null;
  retry_count: number;
  created_at: string;
}

export interface TimeSlot {
  start_time: string; // ISO UTC
  end_time: string;   // ISO UTC
  label: string;      // e.g. "9:00 AM"
  available: boolean;
}

export interface DashboardMetrics {
  totalLeads: number;
  newLeads: number;
  totalAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  aiConversations: number;
  conversionRate: number;
}

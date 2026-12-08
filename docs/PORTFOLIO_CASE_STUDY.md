# Portfolio Case Study: HomeServe AI

## Business Problem
Local home-service businesses (HVAC, plumbing, electrical, cleaning) frequently lose inbound inquiries when technicians are on job sites or after business hours. Manual phone tag and spreadsheet scheduling create slow response times, missed leads, and double-booked arrival windows.

## Solution
**HomeServe AI** provides a 24/7 AI Front Desk & Appointment Automation platform tailored to service businesses:
- **Grounded AI Receptionist**: Built on Google Gemini (`@google/genai`) with 8 server-validated function-calling tools so the AI queries real services, business policies, and open time slots rather than hallucinating prices or availability.
- **Transactional Scheduling**: Computes real availability from operating hours, service durations, buffers, and blocked dates, backed by PostgreSQL GiST exclusion constraints (`no_overlapping_business_appointments`) to prevent concurrent double-bookings.
- **Unified Owner Dashboard**: Gives business owners a Kanban/list Lead CRM, appointment calendar, AI conversation transcripts, live Knowledge Base editor, and embeddable website widget.

## Architecture Highlights
- **Multi-Tenant Isolation**: 16 Supabase PostgreSQL tables with Row-Level Security (`is_business_member`, `is_business_admin`).
- **Cost-Efficient Free-Tier Design**: Uses Gemini free-tier models, Supabase free tier, Resend free tier, and browser-native Web Speech API for voice previews before optional paid telephony (Vapi/Retell/Twilio).
- **Safe Portfolio Demo**: Includes an isolated "ComfortPro Home Services" demonstration tenant so prospective clients can test the full booking and dashboard workflow without credentials.

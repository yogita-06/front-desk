-- ============================================================================
-- HomeServe AI — Demonstration Seed Data ("ComfortPro Home Services")
-- All names, emails, phones, and addresses are strictly fictional.
-- ============================================================================

INSERT INTO public.businesses (
  id, slug, name, industry, tagline, description, phone, email, website,
  address, city, state, postal_code, country, timezone, service_areas,
  ai_receptionist_name, ai_tone, custom_instructions, cancellation_policy,
  brand_color, widget_greeting, approved_domains, booking_buffer_minutes, is_demo
)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'comfortpro-home-services',
  'ComfortPro Home Services',
  'hvac',
  '24/7 HVAC, Plumbing, Electrical & Home Care',
  'Licensed residential and light-commercial HVAC, plumbing, electrical, and deep-cleaning specialists serving Austin & Central Texas.',
  '(512) 555-0190',
  'hello@comfortpro-demo.example.com',
  'https://comfortpro-demo.example.com',
  '4200 Congress Ave, Suite 210',
  'Austin',
  'TX',
  '78704',
  'US',
  'America/Chicago',
  ARRAY['78701', '78702', '78703', '78704', '78705', '78745', '78748', '78759'],
  'Aria',
  'friendly_professional',
  'Always verify the customer ZIP code is within our Austin service area (78701-78759). For gas leaks or active flooding, advise immediate shutoff and offer emergency escalation.',
  'Free cancellation or rescheduling up to 4 hours before the scheduled arrival window. Same-day cancellations may incur a $39 dispatch fee.',
  '#3B82F6',
  'Hi! I''m Aria, ComfortPro''s 24/7 AI front desk. Need AC repair, plumbing, electrical, or cleaning help today?',
  ARRAY['localhost:3000', 'homeserve-ai.netlify.app'],
  15,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

-- Business Hours (Mon-Sat open, Sun emergency/closed)
INSERT INTO public.business_hours (business_id, day_of_week, is_closed, open_time, close_time)
VALUES
  ('11111111-1111-4111-8111-111111111111', 0, TRUE,  '09:00:00', '14:00:00'),
  ('11111111-1111-4111-8111-111111111111', 1, FALSE, '08:00:00', '18:00:00'),
  ('11111111-1111-4111-8111-111111111111', 2, FALSE, '08:00:00', '18:00:00'),
  ('11111111-1111-4111-8111-111111111111', 3, FALSE, '08:00:00', '18:00:00'),
  ('11111111-1111-4111-8111-111111111111', 4, FALSE, '08:00:00', '18:00:00'),
  ('11111111-1111-4111-8111-111111111111', 5, FALSE, '08:00:00', '17:00:00'),
  ('11111111-1111-4111-8111-111111111111', 6, FALSE, '09:00:00', '15:00:00')
ON CONFLICT (business_id, day_of_week) DO NOTHING;

-- Services
INSERT INTO public.services (id, business_id, name, category, description, duration_minutes, price_min, price_max, price_label, requires_address, is_active, sort_order)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111111', 'AC Repair & Diagnostics', 'hvac', 'Complete central AC & heat pump diagnostic, refrigerant check, and electrical inspection.', 90, 89, 249, '$89 diagnostic (waived with repair)', TRUE, TRUE, 1),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111111', 'Seasonal HVAC Tune-Up', 'hvac', '21-point cooling/heating performance tune-up, coil cleaning, and filter check.', 60, 79, 129, '$79–$129', TRUE, TRUE, 2),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111111', 'Emergency Leak & Pipe Repair', 'plumbing', 'Rapid leak detection, burst pipe isolation, and copper/PEX repair.', 90, 120, 350, '$120–$350', TRUE, TRUE, 3),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111111', 'Water Heater Service & Flush', 'plumbing', 'Tank & tankless water heater inspection, sediment flush, and thermostat calibration.', 60, 110, 220, '$110–$220', TRUE, TRUE, 4),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111111', 'Electrical Panel & Breaker Inspection', 'electrical', '200A panel safety audit, breaker replacement, and surge protection check.', 60, 95, 275, '$95–$275', TRUE, TRUE, 5),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111111', 'Whole-Home Deep Cleaning', 'cleaning', 'Eco-friendly top-to-bottom residential deep clean by a 2-person vetted crew.', 180, 180, 340, '$180–$340', TRUE, TRUE, 6)
ON CONFLICT (id) DO NOTHING;

-- Knowledge Base
INSERT INTO public.knowledge_base (business_id, category, title, content, is_active)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'location', 'Service Area & ZIP Codes', 'ComfortPro serves Greater Austin, TX including ZIP codes 78701, 78702, 78703, 78704, 78705, 78745, 78748, and 78759. Same-day dispatch is available for requests booked before 2:00 PM.', TRUE),
  ('11111111-1111-4111-8111-111111111111', 'pricing', 'Diagnostic Fee Policy', 'Our standard diagnostic visit is $89 for HVAC and $95 for Electrical, which is 100% waived when you approve the recommended repair during the same visit.', TRUE),
  ('11111111-1111-4111-8111-111111111111', 'policy', 'Warranty & Satisfaction Guarantee', 'All ComfortPro repairs include a 12-month workmanship warranty and manufacturer parts warranty. Technicians are licensed, background-checked, and insured.', TRUE),
  ('11111111-1111-4111-8111-111111111111', 'faq', 'Emergency After-Hours Support', 'For active water leaks, no-cooling emergencies above 95°F, or electrical hazards, Aria can escalate directly to our on-call dispatch coordinator.', TRUE);

-- Integrations (default status)
INSERT INTO public.integrations (business_id, provider, status, config)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'google_calendar', 'disconnected', '{"note": "Connect Google OAuth credentials in .env.local"}'),
  ('11111111-1111-4111-8111-111111111111', 'resend_email', 'disconnected', '{"note": "Add RESEND_API_KEY in .env.local"}'),
  ('11111111-1111-4111-8111-111111111111', 'hubspot', 'disconnected', '{"note": "Optional CRM sync"}'),
  ('11111111-1111-4111-8111-111111111111', 'whatsapp', 'disconnected', '{"note": "Optional WhatsApp Business Cloud API"}'),
  ('11111111-1111-4111-8111-111111111111', 'vapi', 'disconnected', '{"note": "Optional Voice Telephony"}'),
  ('11111111-1111-4111-8111-111111111111', 'retell', 'disconnected', '{"note": "Optional Voice Telephony"}')
ON CONFLICT (business_id, provider) DO NOTHING;

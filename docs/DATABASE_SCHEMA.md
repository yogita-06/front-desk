# Database Schema & Security

Defined in `supabase/migrations/0001_initial_schema.sql` and `0002_rls_and_functions.sql`.

## Tables (16)
1. `businesses` — Multi-tenant business configuration, AI tone, timezone, service areas, embed settings.
2. `profiles` — User profiles synced from `auth.users` via `handle_new_user()`.
3. `business_members` — Role-based access (`owner`, `admin`, `staff`) linking users to businesses.
4. `customers` — Customer records with `opted_out` & `marketing_opt_in` flags.
5. `services` — Service catalog with durations, price ranges, and address requirements.
6. `leads` — Qualified leads with pipeline stages (`new` → `contacted` → `qualified` → `booked` → `converted` → `lost`).
7. `business_hours` — Weekly open/close schedule per day of week.
8. `staff_availability` — Technicians, holidays, and blocked dates.
9. `appointments` — Bookings protected by `EXCLUDE USING gist (business_id WITH =, tstzrange(start_time, end_time, '[)') WITH &&) WHERE (status IN ('pending', 'confirmed'))`.
10. `conversations` — Chat/voice sessions with intent and `handoff_requested` flag.
11. `messages` — Ordered conversation transcripts.
12. `knowledge_base` — Live FAQs, policies, pricing notes, and location rules.
13. `notifications` — Business owner alerts with idempotency keys.
14. `integrations` — Per-business integration connection status.
15. `follow_ups` — Scheduled follow-up tasks with retry tracking.
16. `audit_logs` — Immutable audit trail of user, AI, and system actions.

## Row-Level Security (RLS)
Every tenant table enforces `is_business_member(business_id)` or `is_business_admin(business_id)` so businesses can never read or modify another business's records.

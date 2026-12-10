# HomeServe AI — Remaining Tasks Checklist (`front-desk`)

**Audit Date:** 2026-12-10

---

## P0 — Critical Launch Blockers
1. **Update `GEMINI_MODEL` in `.env` (and hosting env) from `gemini-2.5-flash` to `gemini-3.5-flash-lite`** — Current model returns `404 NOT_FOUND` from Google Gemini API. (Est: 5 min | Manual: Yes)
2. **Add `authorizeBusinessAccess(businessId)` to `GET` and `PATCH` in `src/app/api/appointments/route.ts`** — Prevents cross-tenant appointment reading/mutation on non-demo businesses. (Est: 1h | Manual: No)
3. **Deploy to Netlify/Vercel & Configure Production Env Vars** — Set `.env` variables in hosting dashboard and verify `/api/health` on live URL. (Est: 1h | Manual: Yes)

## P1 — Required for Paying Clients
1. **Replace Invalid `RESEND_API_KEY` & Verify Sending Domain** — Current key returns `400: API key is invalid`. Obtain valid key from Resend and verify DNS records. (Est: 1h | Manual: Yes | Free Tier)
2. **Add `GOOGLE_CLIENT_ID` to `.env` & Test Live Google Calendar OAuth Sync** — Complete Google Cloud Console OAuth client setup and verify `/api/integrations/google-calendar/connect` + event creation. (Est: 2h | Manual: Yes | Free)
3. **Verify RLS Policies on Remaining 7 Tables & Run Multi-Tenant Isolation Integration Test** — Ensure all 16 tables have complete tenant-scoped RLS policies. (Est: 2h | Manual: No)
4. **Configure Scheduled Cron for `/api/cron/reminders`** — Set up Netlify Scheduled Function or external cron with `CRON_SECRET`. (Est: 1h | Manual: Yes)

## P2 — Optional Future Enhancements
1. **PSTN Telephony Voice AI (Vapi / Retell / Twilio)** — Connect real inbound phone numbers (requires paid telephony provider). (Est: 20h+ | Paid)
2. **HubSpot CRM & WhatsApp Business API** — Add credentials and webhook handlers when clients request them. (Est: 16h+)

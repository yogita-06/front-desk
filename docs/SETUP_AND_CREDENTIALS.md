# Setup & Credentials Guide

HomeServe AI prioritizes **free-tier services** and runs in an isolated **ComfortPro Home Services** demo mode out of the box. Follow these steps to connect live external services.

## 1. Google Gemini API (`GEMINI_API_KEY`) — Free Tier
1. Visit [Google AI Studio](https://aistudio.google.com/apikey).
2. Sign in with a Google account and click **Create API key**.
3. Copy the key into `.env.local`:
   ```env
   GEMINI_API_KEY=your-real-key
   GEMINI_MODEL=gemini-2.5-flash
   ```

## 2. Supabase PostgreSQL & Auth — Free Tier
1. Create a project at [Supabase](https://supabase.com/dashboard).
2. Go to **Project Settings → API** and copy:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only; never expose to the browser)
3. Open the **SQL Editor** in Supabase and run in order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_and_functions.sql`
   3. `supabase/seed.sql`

## 3. Google Calendar API (Optional)
1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Enable **Google Calendar API** and create an **OAuth 2.0 Client ID** (Web application).
3. Add Authorized Redirect URI: `http://localhost:3000/api/integrations/google-calendar/callback` (and your production URL).
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`.

## 4. Transactional Email via Resend (Optional — Free Tier)
1. Create an account at [Resend](https://resend.com/api-keys) (free tier: 3,000 emails/month).
2. Create an API key and set `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`.

## 5. Security & Cron Secrets
Generate random 32-byte hex strings (`openssl rand -hex 32`) for:
- `CRON_SECRET`
- `WEBHOOK_SIGNING_SECRET`

## 6. Optional Voice & CRM Integrations
`VAPI_API_KEY`, `RETELL_API_KEY`, `TWILIO_*`, `HUBSPOT_ACCESS_TOKEN`, and `WHATSAPP_*` are strictly optional. When omitted, the Integrations dashboard displays **Not Connected** honestly.

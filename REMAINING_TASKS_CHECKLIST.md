# HomeServe AI — Remaining Tasks Checklist (`front-desk`)

**Audit Date:** 2026-12-17

---

## P0 — Mandatory Before Public Portfolio Launch
- **All code-level P0 blockers resolved!** (`npm test` 8/8, `npm run build` passed, `npm run test:e2e` 5/5, `README.md` updated).
1. **Deploy to Netlify & Configure Production Env Vars** — Push approved commits and set `.env` variables in Netlify dashboard. *(Est: 1h | Manual: Yes | Paid: No)*

## P1 — Mandatory Before Onboarding Paying Clients
1. **Send Live Test Emails (Confirmation, Reschedule, Cancel, Reminder)** — Add your Resend account email to `EMAIL_TEST_ALLOWLIST` in `.env` and trigger all 4 email flows. *(Est: 15m | Manual: Provide email | Paid: No)*
2. **Verify Live Google Calendar OAuth & Event Sync with Real Google Account** + update `GOOGLE_REDIRECT_URI` for prod. *(Est: 1.5h | Manual: Yes | Paid: No)*
3. **Verify Client Domain in Resend (Per Paying Client)** — Switch `EMAIL_MODE=production` and `EMAIL_FROM` to client's verified domain when onboarding a paying client. *(Est: 0.5h | Manual: Yes | Paid: No)*
4. **Configure External/Netlify Cron for `/api/cron/reminders` & Add Error Monitoring (Sentry)** *(Est: 2h | Manual: Yes | Paid: No)*

## P2 — Optional Future Enhancements (Post-Revenue)
- PSTN Telephony (Vapi / Retell / Twilio), HubSpot CRM, WhatsApp Business API, Stripe Billing.

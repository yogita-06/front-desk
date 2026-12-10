# HomeServe AI — Feature Verification Report (`front-desk`)

**Audit Date:** 2026-12-10  
**Repository:** `C:\Users\jhayo\OneDrive\Desktop\front-desk` (`https://github.com/yogita-06/front-desk.git`)

---

## Verified Test & Build Evidence
- `npm test`: **5/5 passed** (`src/__tests__/homeserve.test.ts`)
- `npm run lint`: **0 errors**
- `npx tsc --noEmit`: **0 errors**
- `npm run build`: **Passed** (Next.js 16.5.0 Turbopack, 23 routes)
- `npm run test:e2e`: **4/4 passed** (`e2e/homeserve.spec.ts` on Chromium: desktop 1280px, tablet 768px, mobile 390px)
- **Neon DB:** 16 tables verified (`appointments`, `audit_logs`, `business_hours`, `business_members`, `businesses`, `conversations`, `customers`, `follow_ups`, `integrations`, `knowledge_base`, `leads`, `messages`, `notifications`, `profiles`, `services`, `staff_availability`), `homeserve_app` role verified, 9 RLS tables, `no_overlapping_business_appointments` GiST exclusion constraint verified.
- **Gemini API:** `GEMINI_MODEL=gemini-2.5-flash` in `.env` returned `404 NOT_FOUND`; `gemini-3.5-flash-lite` returned `PONG`.
- **Resend API:** `GET https://api.resend.com/domains` returned `400: API key is invalid`.
- **Google Calendar:** `GOOGLE_CLIENT_ID` missing from `.env`; `isGoogleCalendarConfigured()` returns `false`.
- **Voice AI:** `/voice` Web Speech API (`SpeechRecognition` + `speechSynthesis`) + Three.js `ReceptionistOrb` verified in Playwright; Vapi/Retell/Twilio keys unconfigured.
- **Security Audit:** `AUTH_SECRET` was missing in `.env` (fallback to `WEBHOOK_SIGNING_SECRET`) and was generated locally in `.env`. `GET/PATCH /api/appointments` does not call `authorizeBusinessAccess(businessId)`.

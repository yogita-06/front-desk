# HomeServe AI — Deployment Readiness Report (`front-desk`)

**Audit Date:** 2026-12-10  
**Repository:** `https://github.com/yogita-06/front-desk.git` (`main`, commit `c75180b`)

---

## Build & Verification Status
- `npm test`: **5/5 passed**
- `npm run lint`: **Passed**
- `npx tsc --noEmit`: **Passed**
- `npm run build`: **Passed**
- `npm run test:e2e`: **4/4 Playwright tests passed**
- `netlify.toml`: **Present & configured**

## Environment & Integration Status
| Variable | Configured in `.env`? | Live Status | Action Needed |
|---|---|---|---|
| `DATABASE_URL` / `DATABASE_APP_URL` | Yes | **Verified OK** (16 tables, `homeserve_app`) | Copy to Netlify/Vercel env |
| `AUTH_SECRET` | Yes (generated 2026-12-10) | **Ready** | Copy to Netlify/Vercel env |
| `GEMINI_API_KEY` | Yes | **Valid Key** | Copy to host env |
| `GEMINI_MODEL` | Yes (`gemini-2.5-flash`) | **404 Error** | Change to `gemini-3.5-flash-lite` |
| `GOOGLE_CLIENT_ID` | **No (Missing)** | Unconfigured | Add from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` / `REDIRECT_URI` | Yes | Pending Client ID | Update redirect URI for prod domain |
| `RESEND_API_KEY` | Yes | **Invalid Key (400)** | Replace with valid Resend key |
| `VAPI_*` / `RETELL_*` / `TWILIO_*` / `HUBSPOT_*` / `WHATSAPP_*` | No | Optional (P2) | Leave unset unless needed |

## Verdict
- **Deploy as Portfolio Demo:** **YES** (after updating `GEMINI_MODEL=gemini-3.5-flash-lite` and setting env vars on Netlify/Vercel).
- **Onboard Paying Clients:** **NO** (fix `GET/PATCH /api/appointments` auth guard, replace invalid `RESEND_API_KEY`, and add `GOOGLE_CLIENT_ID`).

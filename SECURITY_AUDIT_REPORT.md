# HomeServe AI — Security Audit Report (`front-desk`)

**Audit Date:** 2026-12-17  
**Overall Security Rating:** **LOW RISK (Hardening Complete for Portfolio & Early Client Launches)**

---

## Verified Security Controls
- **Git Secret Hygiene:** `.gitignore` excludes `.env*` (`!.env.example`); zero credentials in tracked files.
- **Session Auth:** `bcryptjs` + `jose` HS256 `httpOnly` `sameSite: lax` cookies (`src/lib/auth/session.ts`). Production throws if `AUTH_SECRET` is missing/short (fallback removed in prod).
- **Restricted Runtime DB Role & Live RLS:** `homeserve_app` (`rolsuper=false, rolbypassrls=false`) with transaction-scoped `app.current_user_id` (`withDbUserContext`), verified live. System cron uses `withDbBypassRls` behind `CRON_SECRET` Bearer auth.
- **Rate Limiting & Embed Origin Guard:** `/api/chat` (30 req/min) and `POST /api/appointments` (20 req/min) are IP-throttled. `/api/chat` enforces `businesses.approved_domains` & `EMBED_ALLOWED_ORIGINS` for `embed_widget` channel.
- **Email Demo Isolation & Allowlist:** Public demo visitors (`is_demo = true`) are blocked from triggering real Resend emails (`blocked_demo`). In `EMAIL_MODE=test`, only `EMAIL_TEST_ALLOWLIST` addresses can receive emails.
- **Google Calendar OAuth:** `authorizeNonDemoOwnerOrAdmin` (403 on demo/non-owner), HS256 JWT state + `httpOnly` cookie + nonce replay guard + AES-256-GCM encrypted tokens.

## Remaining Low-Priority Items (P1/P2)
1. **[LOW] In-Memory Rate Limiter & OAuth Nonces:** Move `rateBuckets` and `usedOAuthNonces` to PostgreSQL/Upstash Redis for multi-instance serverless scaling.

# HomeServe AI — Security Audit Report (`front-desk`)

**Audit Date:** 2026-12-10  
**Overall Security Rating:** **MODERATE-LOW RISK (1 High-Priority Auth Gap Found)**

---

## Verified Security Controls
- **Git Secret Hygiene:** `.gitignore` excludes `.env*` (`!.env.example`); secret scan of tracked/untracked source files found zero leaked credentials.
- **Session Auth:** `bcryptjs` password hashing + `jose` HS256 `httpOnly` `sameSite: lax` cookies (`src/lib/auth/session.ts`). Dedicated `AUTH_SECRET` was missing in `.env` and has now been securely generated locally.
- **Restricted Runtime DB Role:** `DATABASE_APP_URL` connects as `homeserve_app` (verified live).
- **Rate Limiting & Prompt Injection Guard:** `src/app/api/chat/route.ts` enforces IP rate limiting (`30 req/min`) and `detectPromptInjection`.
- **Security Headers:** `netlify.toml` configures `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Frame-Options: ALLOWALL` scoped only to `/embed/*`.

## Open Security Issues
1. **[HIGH] Missing Tenant Authorization on `GET` & `PATCH /api/appointments`:** `src/app/api/appointments/route.ts` reads `businessId` from query/body without calling `authorizeBusinessAccess(businessId)` (unlike `/api/dashboard` and `/api/leads` which do). For non-demo businesses, this exposes appointments cross-tenant.
2. **[MEDIUM] Fallback Secret Chain in `src/lib/auth/session.ts`:** `getJwtSecret()` falls back to `WEBHOOK_SIGNING_SECRET`, `CRON_SECRET`, or a hardcoded string if `AUTH_SECRET` is unset in production. In production (`NODE_ENV === "production"`), missing `AUTH_SECRET` should throw instead of falling back.
3. **[LOW] 9 of 16 Tables Have RLS Enabled:** Audit of `pg_tables` showed `rls_tables=9` out of `16`. Verify whether the remaining 7 tables require RLS policies.

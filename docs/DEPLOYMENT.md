# Deployment Guide (Netlify / Vercel)

## Deploying to Netlify (Free Tier Compatible)
1. Push this repository to GitHub.
2. Connect the repository in **Netlify → Add new site → Import an existing project**.
3. Build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `.next` (handled automatically by `@netlify/plugin-nextjs`)
4. Add environment variables from `.env.example` in **Site configuration → Environment variables**.
   - Never prefix `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, or `CRON_SECRET` with `NEXT_PUBLIC_`.

## Scheduled Reminders & Free-Tier Limitations
- `POST /api/cron/reminders` processes upcoming appointments within 24 hours.
- **Free-tier limitation**: Netlify Scheduled Functions run at most once per minute/hour depending on plan, and GitHub Actions or cron-job.org can invoke `POST /api/cron/reminders` with `Authorization: Bearer $CRON_SECRET` on a 15-minute or hourly cadence at $0 cost.
- Idempotency (`reminder_sent_at` and `notifications.idempotency_key`) prevents duplicate reminder emails if a cron job retries.

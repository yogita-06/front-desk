# API Reference

| Method | Endpoint | Purpose | Auth / Protection |
|---|---|---|---|
| `GET` | `/api/health` | Integration & system status | Public |
| `POST` | `/api/chat` | Conversational AI receptionist turn | Rate limited + Zod + Injection guard |
| `GET` | `/api/availability` | Compute open time slots (`date`, `serviceId`, `businessSlug`) | Zod |
| `GET` | `/api/appointments` | List appointments for a business | Business scope |
| `POST` | `/api/appointments` | Book appointment atomically (`confirmedByCustomer: true`) | Zod + Idempotency + Conflict check |
| `PATCH` | `/api/appointments` | Reschedule or cancel appointment (`action: "reschedule" \| "cancel"`) | Zod |
| `GET` | `/api/leads` | List leads or export CSV (`?format=csv`) | `authorizeBusinessAccess` |
| `POST` | `/api/leads` | Create qualified lead | Zod |
| `PATCH` | `/api/leads` | Update lead pipeline status or notes | `authorizeBusinessAccess` + Zod |
| `GET/POST/DELETE` | `/api/knowledge-base` | Manage live AI knowledge base entries | `authorizeBusinessAccess` + Zod |
| `GET/PATCH` | `/api/dashboard` | Fetch aggregated metrics/CRM snapshot or update settings | `authorizeBusinessAccess` + Zod |
| `POST` | `/api/cron/reminders` | Dispatch 24h appointment email reminders | `Authorization: Bearer $CRON_SECRET` |

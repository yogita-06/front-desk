# HomeServe AI — 24/7 AI Front Desk & Appointment Automation Platform

**HomeServe AI** is a full-stack, multi-tenant SaaS platform that gives HVAC, plumbing, electrical, cleaning, and appointment-based service businesses an intelligent 24/7 virtual receptionist powered by **Google Gemini**, **Neon PostgreSQL + Drizzle ORM**, and **Next.js**.

---

## Key Capabilities

- **Real Gemini AI Receptionist (`@google/genai`)**: Understands natural language, maintains context, answers from a live business knowledge base, and executes 8 server-validated tools (`get_business_information`, `get_services`, `check_availability`, `create_lead`, `book_appointment`, `reschedule_appointment`, `cancel_appointment`, `request_human_support`).
- **Atomic Appointment Scheduling Engine**: Calculates open arrival windows from business hours, service durations, buffers, and blocked dates, with PostgreSQL GiST exclusion constraints preventing double-booking.
- **Business Owner Admin Dashboard (`/dashboard`)**: KPI metrics, Recharts analytics, Lead CRM (List + Kanban + CSV export), Appointment management, AI Conversation transcripts, live Knowledge Base editor, Integrations status, and Embed Snippet generator.
- **Embeddable Chatbot Widget (`public/embed.js` & `/embed/[slug]`)**: One-line script embed with configurable brand color and custom greeting.
- **Browser Voice AI (`/voice`)**: Interactive 3D orb + Web Speech API voice session with live transcription, clearly separated from optional PSTN telephony (Vapi / Retell / Twilio).
- **Portfolio Demo Mode ("ComfortPro Home Services")**: Fully functional, isolated demonstration environment requiring zero credentials to explore.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Motion, React Three Fiber, Recharts, Lucide React
- **AI**: Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`)
- **Database & Auth**: Neon PostgreSQL + Drizzle ORM (16 tables, transaction-scoped RLS, atomic booking RPC, restricted `homeserve_app` role) & PostgreSQL Session Auth (`bcryptjs` + `jose`)
- **Email & Calendar**: Resend (Test Mode with `onboarding@resend.dev` & allowlist, or Production verified domain) + Google Calendar OAuth 2.0 (AES-256-GCM encrypted tokens)
- **Validation & Testing**: Zod, Vitest, Playwright E2E

---

## Quick Start

1. **Install dependencies**
   ```bash
   npm install --legacy-peer-deps
   ```
2. **Configure environment**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `GEMINI_API_KEY`, `DATABASE_URL`, and `AUTH_SECRET` (see [docs/SETUP_AND_CREDENTIALS.md](docs/SETUP_AND_CREDENTIALS.md)). Without external keys, the app runs cleanly in **ComfortPro Demo Mode**.
3. **Run development server**
   ```bash
   npm run dev
   ```
4. **Run tests & checks**
   ```bash
   npm test
   npm run lint
   npm run build
   ```

---

## Documentation Index

- [Setup & Credentials Guide](docs/SETUP_AND_CREDENTIALS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API_REFERENCE.md)
- [Database Schema & RLS](docs/DATABASE_SCHEMA.md)
- [Deployment Guide (Netlify / Vercel)](docs/DEPLOYMENT.md)
- [Client Customization & Chatbot Embedding](docs/CLIENT_CUSTOMIZATION_AND_EMBEDDING.md)
- [Portfolio Case Study](docs/PORTFOLIO_CASE_STUDY.md)
- [Demo Presentation Script](docs/DEMO_PRESENTATION_SCRIPT.md)

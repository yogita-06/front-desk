# System Architecture

## High-Level Flow

1. **Presentation Layer (Next.js App Router + React 19)**
   - `/` Landing Page with React Bits animations, Three.js 3D orb, and embedded Live AI Demo.
   - `/dashboard` Business Owner Admin CRM, Calendar, Analytics, Knowledge Base, and Settings.
   - `/embed/[slug]` & `public/embed.js` Reusable cross-origin client widget.
   - `/voice` Browser-based Web Speech API voice receptionist.
2. **API & Validation Layer (`src/app/api/*`)**
   - Every request is validated with **Zod** (`src/lib/validation/schemas.ts`).
   - `/api/chat` enforces sliding-window rate limiting and prompt-injection filtering (`src/lib/security/rate-limit.ts`).
   - Admin mutations verify authorization via `authorizeBusinessAccess`.
3. **AI Receptionist Orchestrator (`src/lib/ai/gemini-receptionist.ts`)**
   - Uses `@google/genai` with `FunctionDeclaration` tool definitions.
   - Executes a bounded tool-calling loop (up to 5 hops), validating every tool argument with Zod before calling `repository.ts`.
4. **Scheduling & Data Layer (`src/lib/scheduling/engine.ts` + `src/lib/data/repository.ts`)**
   - Uses Supabase PostgreSQL (`book_appointment_atomic` + GiST exclusion constraint) when configured, or the isolated `ComfortPro` demo store when running in portfolio demo mode.

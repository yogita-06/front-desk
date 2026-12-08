"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Bot,
  CalendarClock,
  Check,
  MailCheck,
  ShieldCheck,
  Users,
} from "lucide-react";
import { SpotlightCard } from "@/components/react-bits/SpotlightCard";
import { CountUp } from "@/components/react-bits/CountUp";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    id: "receptionist",
    label: "AI Receptionist",
    icon: Bot,
    title: "Context-aware Gemini receptionist grounded in your business",
    description:
      "Understands natural language, asks qualifying follow-ups, checks ZIP codes, and answers pricing or warranty questions from your live knowledge base.",
    bullets: [
      "Structured tool calling — never fabricates prices or availability",
      "Escalates emergencies (gas leaks, flooding) to human staff",
      "Configurable tone, receptionist name, and custom instructions",
    ],
  },
  {
    id: "scheduling",
    label: "Smart Scheduling",
    icon: CalendarClock,
    title: "Real-time slot engine with atomic double-booking protection",
    description:
      "Computes open windows from business hours, service durations, buffer times, holidays, and existing bookings with PostgreSQL exclusion constraints.",
    bullets: [
      "Timezone-consistent storage & display",
      "Instant booking, rescheduling, and cancellation via confirmation code",
      "Optional Google Calendar synchronization",
    ],
  },
  {
    id: "qualification",
    label: "Lead Qualification",
    icon: ShieldCheck,
    title: "Every visitor qualified and scored automatically",
    description:
      "Captures name, email, phone, service address, urgency level, and issue summary before routing to your Kanban pipeline.",
    bullets: [
      "Detects emergency vs. routine maintenance intent",
      "Prevents duplicate records with idempotency keys",
      "Triggers instant business owner notifications",
    ],
  },
  {
    id: "crm",
    label: "Customer CRM",
    icon: Users,
    title: "Full customer history, notes, and pipeline stages",
    description:
      "Manage leads from New → Contacted → Qualified → Booked → Converted with search, filtering, and one-click CSV export.",
    bullets: [
      "Linked conversation transcripts per customer",
      "Role-based access & multi-tenant data isolation",
      "Customer data deletion & retention controls",
    ],
  },
  {
    id: "analytics",
    label: "Business Analytics",
    icon: BarChart3,
    title: "Actionable metrics without spreadsheet exports",
    description:
      "Track total leads, confirmed vs. completed appointments, AI conversations, and lead-to-booking conversion rates in real time.",
    bullets: [
      "Interactive Recharts visualizations",
      "Date-range filtering & channel breakdown",
      "Audit logs for every AI and user action",
    ],
  },
  {
    id: "followups",
    label: "Automated Follow-ups",
    icon: MailCheck,
    title: "24h reminders and lead follow-ups that respect opt-outs",
    description:
      "Automated pre-appointment reminders and customizable follow-up drafts for qualified leads that haven't booked yet.",
    bullets: [
      "Idempotent delivery tracking prevents duplicate emails",
      "Admin review queue or automated dispatch",
      "Respects customer opt-out preferences",
    ],
  },
];

export function FeatureShowcaseSection() {
  const [activeId, setActiveId] = useState(FEATURES[0].id);
  const active = FEATURES.find((f) => f.id === activeId) ?? FEATURES[0];
  const ActiveIcon = active.icon;

  return (
    <section
      id="features"
      className="border-y border-slate-200/70 dark:border-slate-800/70 bg-slate-50/60 dark:bg-[#070B19]"
    >
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-500">
              Platform Capabilities
            </p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Built like an enterprise SaaS, tailored for local service teams
            </h2>
          </div>

          <div className="flex gap-6">
            <div>
              <div className="text-2xl font-bold text-blue-500">
                <CountUp to={8} />
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Validated AI Tools
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-violet-500">
                <CountUp to={16} />
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                RLS-Secured Tables
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-500">
                <CountUp to={100} suffix="%" />
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Server-Validated
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Feature Tabs + Detail Card */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              const isSelected = feat.id === activeId;
              return (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => setActiveId(feat.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all cursor-pointer",
                    isSelected
                      ? "border-blue-500/60 bg-blue-500/10 text-foreground shadow-sm"
                      : "border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#0B1021]/60 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isSelected ? "text-blue-500" : "text-slate-400"
                    )}
                  />
                  <span>{feat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <SpotlightCard className="h-full p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600/20 to-violet-600/20 border border-blue-500/30 text-blue-500">
                  <ActiveIcon className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold">{active.title}</h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {active.description}
                </p>
              </div>

              <ul className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-slate-800/70">
                {active.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </SpotlightCard>
          </div>
        </div>
      </div>
    </section>
  );
}

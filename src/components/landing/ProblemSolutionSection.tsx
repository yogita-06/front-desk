"use client";

import React from "react";
import {
  CalendarX,
  Clock,
  Headphones,
  MoonStar,
  PhoneMissed,
  UserMinus,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { SpotlightCard } from "@/components/react-bits/SpotlightCard";

const PROBLEMS = [
  {
    icon: PhoneMissed,
    problem: "Missed Customer Calls",
    detail: "Technicians on-site can't answer phones, sending callers straight to voicemail.",
    solution: "24/7 AI receptionist engages visitors & callers instantly with zero hold time.",
  },
  {
    icon: UserMinus,
    problem: "Lost High-Intent Leads",
    detail: "Prospects move on to the next contractor if they don't get a fast reply.",
    solution: "Captures name, contact info, ZIP code, and urgency into your CRM automatically.",
  },
  {
    icon: CalendarX,
    problem: "Manual Scheduling Friction",
    detail: "Back-and-forth texts and spreadsheets cause double-bookings and errors.",
    solution: "Real-time availability engine with database-level double-booking prevention.",
  },
  {
    icon: Clock,
    problem: "Slow Customer Responses",
    detail: "Delayed quotes and FAQ replies lower booking conversion rates.",
    solution: "Answers pricing, service area, and policy questions grounded in your knowledge base.",
  },
  {
    icon: Headphones,
    problem: "Heavy Admin Workload",
    detail: "Office staff spend hours confirming, rescheduling, and chasing follow-ups.",
    solution: "Automates confirmations, reminders, cancellations, and follow-up tasks.",
  },
  {
    icon: MoonStar,
    problem: "Limited After-Hours Coverage",
    detail: "Evening and weekend emergencies go unhandled until Monday morning.",
    solution: "Qualifies urgent requests 24/7 and escalates emergencies to on-call staff.",
  },
];

export function ProblemSolutionSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="max-w-2xl space-y-3 mb-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-500">
          Why HomeServe AI
        </p>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Every missed inquiry is a booked job for your competitor
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          Replace voicemail tag and manual calendar juggling with an intelligent
          front desk built specifically for service businesses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {PROBLEMS.map((item) => {
          const Icon = item.icon;
          return (
            <SpotlightCard key={item.problem} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">{item.problem}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.detail}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/80 flex items-start gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{item.solution}</span>
              </div>
            </SpotlightCard>
          );
        })}
      </div>

      <div className="mt-8 flex justify-end">
        <a
          href="#live-demo"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-500 hover:text-blue-400"
        >
          See it solve a live AC repair inquiry <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}

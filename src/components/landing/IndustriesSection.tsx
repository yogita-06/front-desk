"use client";

import React from "react";
import {
  Building2,
  Car,
  Droplets,
  Scissors,
  Sparkles,
  Stethoscope,
  ThermometerSnowflake,
  Zap,
} from "lucide-react";
import { SpotlightCard } from "@/components/react-bits/SpotlightCard";

const INDUSTRIES = [
  {
    name: "HVAC",
    icon: ThermometerSnowflake,
    desc: "Emergency no-cool triage, seasonal tune-ups, and ZIP-based dispatch.",
  },
  {
    name: "Plumbing",
    icon: Droplets,
    desc: "Leak urgency qualification, water heater diagnostics, and instant booking.",
  },
  {
    name: "Electrical Services",
    icon: Zap,
    desc: "Panel inspections, EV charger quotes, and safety escalation workflows.",
  },
  {
    name: "Cleaning Services",
    icon: Sparkles,
    desc: "Home size estimation, recurring clean scheduling, and crew windows.",
  },
  {
    name: "Beauty Salons",
    icon: Scissors,
    desc: "Stylist-aware duration booking, deposits info, and automated reminders.",
  },
  {
    name: "Real Estate",
    icon: Building2,
    desc: "Property tour scheduling, buyer qualification, and agent handoff.",
  },
  {
    name: "Automotive Services",
    icon: Car,
    desc: "Bay availability, maintenance packages, and drop-off confirmations.",
  },
  {
    name: "Dental Clinics",
    icon: Stethoscope,
    desc: "New patient intake, hygiene slot booking, and rescheduling.",
  },
];

export function IndustriesSection() {
  return (
    <section
      id="industries"
      className="border-y border-slate-200/70 dark:border-slate-800/70 bg-slate-50/60 dark:bg-[#070B19]"
    >
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-500">
            Extensible Architecture
          </p>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Purpose-built for home services, ready for any appointment business
          </h2>
          <p className="text-slate-600 dark:text-slate-400">
            Configure services, durations, operating hours, and knowledge base
            rules per business tenant without touching code.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INDUSTRIES.map((ind) => {
            const Icon = ind.icon;
            return (
              <SpotlightCard key={ind.name} className="p-5 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{ind.name}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {ind.desc}
                </p>
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}

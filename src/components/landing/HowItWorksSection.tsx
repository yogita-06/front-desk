"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Bot,
  CalendarSearch,
  CheckCircle2,
  ClipboardCheck,
  LayoutDashboard,
  MessageCircle,
} from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Customer Inquiry",
    desc: "Visitor asks about AC repair, plumbing, or pricing via web chat or widget.",
    icon: MessageCircle,
  },
  {
    step: "02",
    title: "AI Receptionist",
    desc: "Gemini-powered Aria understands intent and checks your live knowledge base.",
    icon: Bot,
  },
  {
    step: "03",
    title: "Lead Qualification",
    desc: "Captures ZIP code, urgency, contact info, and saves the lead to CRM.",
    icon: ClipboardCheck,
  },
  {
    step: "04",
    title: "Availability Check",
    desc: "Queries real business hours, durations, buffers, and existing bookings.",
    icon: CalendarSearch,
  },
  {
    step: "05",
    title: "Appointment Booking",
    desc: "Confirms details with the customer, locks slot atomically, and syncs calendar.",
    icon: CheckCircle2,
  },
  {
    step: "06",
    title: "Business Dashboard",
    desc: "Owner sees live metrics, transcripts, notifications, and scheduled reminders.",
    icon: LayoutDashboard,
  },
];

export function HowItWorksSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-500">
          End-to-End Automation
        </p>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          From first message to confirmed job in under 60 seconds
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.step}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: idx * 0.07, duration: 0.4 }}
              className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#0B1021]/80 p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-blue-500">
                  {item.step}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <h3 className="text-sm font-semibold">{item.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  CalendarCheck,
  Mic,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Aurora } from "@/components/react-bits/Aurora";
import { BlurText } from "@/components/react-bits/BlurText";
import { ReceptionistOrb } from "@/components/three/ReceptionistOrb";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function HeroSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden border-b border-slate-200/70 dark:border-slate-800/70 bg-grid-pattern">
      <Aurora intensity={0.26} />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="default" className="px-3 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by Google Gemini &amp; Real-Time Scheduling
            </Badge>

            <BlurText
              as="h1"
              text="Your Front Desk. Powered by AI. Available 24/7."
              className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]"
            />

            <p className="max-w-2xl text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              Capture every lead, automate appointment scheduling and deliver
              exceptional customer experiences — even when your team is
              unavailable.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a href="#live-demo">
                <Button variant="gradient" size="lg">
                  Try Live AI Demo
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </a>
              <Link href="/dashboard">
                <Button variant="outline" size="lg">
                  Book a Demo / Admin View
                </Button>
              </Link>
              <Link href="/voice">
                <Button variant="ghost" size="lg">
                  <Mic className="h-4 w-4 text-violet-400" />
                  Voice AI Preview
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg border-t border-slate-200/70 dark:border-slate-800/70">
              <div>
                <div className="text-xl font-bold text-foreground">24/7</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Instant response
                </div>
              </div>
              <div>
                <div className="text-xl font-bold text-foreground">&lt; 2s</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Slot lookup &amp; reply
                </div>
              </div>
              <div>
                <div className="text-xl font-bold text-foreground">0</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Double bookings
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive 3D Orb + Live Previews */}
          <div className="lg:col-span-5 relative flex flex-col items-center justify-center">
            <ReceptionistOrb mode="idle" className="h-64 w-64 sm:h-72 sm:w-72" />

            {/* Animated Conversation Preview Card */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.5 }}
              className="w-full max-w-sm rounded-2xl glass-panel p-4 shadow-xl space-y-2.5 -mt-6 z-10"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-foreground">Aria • AI Receptionist</span>
                <span className="inline-flex items-center gap-1 text-emerald-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active
                </span>
              </div>
              <div className="rounded-lg bg-slate-100/80 dark:bg-[#131B36]/80 px-3 py-2 text-xs">
                &ldquo;My AC stopped cooling in 78704. Can someone come tomorrow?&rdquo;
              </div>
              <div className="rounded-lg bg-blue-600/15 border border-blue-500/20 px-3 py-2 text-xs text-blue-700 dark:text-blue-200">
                &ldquo;78704 is in our Austin zone! I have 9:00 AM and 1:00 PM open tomorrow—shall I reserve 9:00 AM?&rdquo;
              </div>
            </motion.div>

            {/* Floating Notification Pills */}
            <div className="mt-3 flex flex-wrap justify-center gap-2.5">
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.45, duration: 0.45 }}
                className="flex items-center gap-2 rounded-full glass-panel px-3 py-1.5 text-xs shadow-md"
              >
                <CalendarCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>Booking Confirmed • HS-8492A</span>
              </motion.div>
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6, duration: 0.45 }}
                className="flex items-center gap-2 rounded-full glass-panel px-3 py-1.5 text-xs shadow-md"
              >
                <UserCheck className="h-3.5 w-3.5 text-blue-500" />
                <span>Lead Qualified • HVAC</span>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

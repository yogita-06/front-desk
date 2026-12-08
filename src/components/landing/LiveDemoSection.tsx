"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, LayoutDashboard, Mic } from "lucide-react";
import { ReceptionistChat } from "@/components/chat/ReceptionistChat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function LiveDemoSection() {
  return (
    <section id="live-demo" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <Badge variant="violet">Interactive Portfolio Demo</Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Test ComfortPro&apos;s AI Receptionist right now
          </h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            No sign-up required. Ask about AC repair, check ZIP code 78704,
            pick an open appointment slot, and confirm a booking—then inspect
            your new lead &amp; appointment inside the Admin Dashboard.
          </p>

          <div className="space-y-3 text-sm">
            {[
              "Try: \"I need someone to repair my AC\"",
              "Pick a service card or select a date to load live slots",
              "Complete a booking and receive a confirmation code",
              "Open the Admin Demo Dashboard to see metrics update",
            ].map((step) => (
              <div key={step} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span className="text-slate-700 dark:text-slate-300">{step}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/dashboard">
              <Button variant="outline">
                <LayoutDashboard className="h-4 w-4" />
                Open Admin Demo Dashboard
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/voice">
              <Button variant="ghost">
                <Mic className="h-4 w-4 text-violet-500" />
                Try Voice AI Mode
              </Button>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ReceptionistChat />
        </div>
      </div>
    </section>
  );
}

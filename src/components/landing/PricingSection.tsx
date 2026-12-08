"use client";

import React from "react";
import { Check, Info } from "lucide-react";
import { SpotlightCard } from "@/components/react-bits/SpotlightCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const PACKAGES = [
  {
    name: "Starter",
    price: "$490",
    period: "illustrative setup / mo",
    desc: "Ideal for single-location trades teams automating lead capture and web booking.",
    highlight: false,
    features: [
      "24/7 Gemini AI Web Receptionist",
      "Up to 1,000 AI conversations / mo",
      "Real-time slot scheduling & conflict protection",
      "Lead CRM & CSV export",
      "Embeddable website chat widget",
    ],
  },
  {
    name: "Professional",
    price: "$990",
    period: "illustrative setup / mo",
    desc: "Designed for growing HVAC, plumbing, and multi-crew service businesses.",
    highlight: true,
    features: [
      "Everything in Starter",
      "Google Calendar two-way sync",
      "Automated email confirmations & 24h reminders",
      "Custom Knowledge Base & AI tone tuning",
      "Human handoff escalation & follow-up workflows",
    ],
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "tailored deployment",
    desc: "Multi-branch operations needing custom CRM, WhatsApp, and Voice AI telephony.",
    highlight: false,
    features: [
      "Multi-business tenant isolation (RLS)",
      "Optional Vapi / Retell / Twilio phone integration",
      "HubSpot & webhook automation",
      "Dedicated SLA & custom onboarding",
      "Custom data retention & audit reporting",
    ],
  },
];

export function PricingSection() {
  return (
    <section
      id="pricing"
      className="border-y border-slate-200/70 dark:border-slate-800/70 bg-slate-50/60 dark:bg-[#070B19]"
    >
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <Badge variant="neutral">
            <Info className="h-3.5 w-3.5" />
            Illustrative Sample Service Packages
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Flexible deployment packages for every stage
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            These tiers are illustrative sample packages demonstrating how HomeServe AI
            can be packaged for client engagements—not an active online subscription checkout.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PACKAGES.map((pkg) => (
            <SpotlightCard
              key={pkg.name}
              className={`flex flex-col justify-between p-7 ${
                pkg.highlight
                  ? "border-blue-500/60 ring-1 ring-blue-500/30"
                  : ""
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{pkg.name}</h3>
                  {pkg.highlight && <Badge variant="default">Most Popular</Badge>}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold">{pkg.price}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {pkg.period}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {pkg.desc}
                </p>

                <ul className="space-y-2.5 pt-4 border-t border-slate-200/70 dark:border-slate-800/70">
                  {pkg.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <a href="#contact">
                  <Button
                    variant={pkg.highlight ? "gradient" : "outline"}
                    className="w-full"
                  >
                    Request Custom Proposal
                  </Button>
                </a>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
